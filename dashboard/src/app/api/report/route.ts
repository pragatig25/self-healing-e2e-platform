import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const REPORT_PATHS = [
  path.resolve(process.cwd(), "..", "healer-core", "reports", "healing-report.json"),
  path.resolve(process.cwd(), "public", "healing-report.json"),
];

export async function GET() {
  for (const reportPath of REPORT_PATHS) {
    if (fs.existsSync(reportPath)) {
      const raw = fs.readFileSync(reportPath, "utf-8");
      const report = JSON.parse(raw);
      return NextResponse.json(report);
    }
  }

  return NextResponse.json(
    { error: "No healing report found. Run the test suite first." },
    { status: 404 }
  );
}
