import { NextRequest, NextResponse } from "next/server";
import { execSync } from "child_process";

function runGh(args: string): string {
  return execSync(`gh ${args}`, {
    encoding: "utf-8",
    timeout: 15_000,
    env: { ...process.env, GH_TOKEN: process.env.GITHUB_TOKEN || process.env.GH_TOKEN },
  }).trim();
}

function ghAvailable(): boolean {
  try {
    execSync("gh auth status", { encoding: "utf-8", timeout: 5_000 });
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  if (!ghAvailable()) {
    return NextResponse.json({ authenticated: false, prs: [] });
  }

  try {
    const raw = runGh('pr list --json number,title,state,url,labels,createdAt --label "self-healing" --limit 10');
    const prs = JSON.parse(raw);
    return NextResponse.json({ authenticated: true, prs });
  } catch {
    return NextResponse.json({ authenticated: true, prs: [] });
  }
}

export async function POST(req: NextRequest) {
  if (!ghAvailable()) {
    return NextResponse.json({ error: "GitHub CLI not authenticated" }, { status: 401 });
  }

  const body = await req.json();
  const { action, prNumber } = body;

  if (!prNumber) {
    return NextResponse.json({ error: "prNumber required" }, { status: 400 });
  }

  try {
    if (action === "approve") {
      runGh(`pr review ${prNumber} --approve --body "Approved via Self-Healing Dashboard"`);
      return NextResponse.json({ success: true, action: "approved", prNumber });
    }

    if (action === "merge") {
      runGh(`pr merge ${prNumber} --squash --delete-branch`);
      return NextResponse.json({ success: true, action: "merged", prNumber });
    }

    if (action === "close") {
      runGh(`pr close ${prNumber}`);
      return NextResponse.json({ success: true, action: "closed", prNumber });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
