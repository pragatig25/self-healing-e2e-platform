"use client";

import { useState, useEffect, useCallback } from "react";
import type { HealingEvent } from "@/lib/types";

interface GitHubPR {
  number: number;
  title: string;
  state: string;
  url: string;
  createdAt: string;
  labels: { name: string }[];
}

interface PRApprovalPanelProps {
  events: HealingEvent[];
  runId: string;
}

type ActionState = "idle" | "loading" | "done" | "error";

export function PRApprovalPanel({ events, runId }: PRApprovalPanelProps) {
  const successEvents = events.filter((e) => e.status === "success");

  const [ghConnected, setGhConnected] = useState(false);
  const [prs, setPrs] = useState<GitHubPR[]>([]);
  const [prActions, setPrActions] = useState<Record<number, ActionState>>({});
  const [actionLog, setActionLog] = useState<string[]>([]);

  const fetchPRs = useCallback(async () => {
    try {
      const res = await fetch("/api/github");
      const data = await res.json();
      setGhConnected(data.authenticated ?? false);
      setPrs(data.prs ?? []);
    } catch {
      setGhConnected(false);
    }
  }, []);

  useEffect(() => {
    fetchPRs();
  }, [fetchPRs]);

  async function handlePRAction(prNumber: number, action: "approve" | "merge" | "close") {
    setPrActions((prev) => ({ ...prev, [prNumber]: "loading" }));
    try {
      const res = await fetch("/api/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, prNumber }),
      });
      const data = await res.json();
      if (data.success) {
        setPrActions((prev) => ({ ...prev, [prNumber]: "done" }));
        setActionLog((prev) => [`PR #${prNumber} ${action}d`, ...prev.slice(0, 4)]);
        await fetchPRs();
      } else {
        setPrActions((prev) => ({ ...prev, [prNumber]: "error" }));
        setActionLog((prev) => [`Failed to ${action} PR #${prNumber}: ${data.error}`, ...prev.slice(0, 4)]);
      }
    } catch {
      setPrActions((prev) => ({ ...prev, [prNumber]: "error" }));
    }
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold">PR Approval Control</h3>
          <p className="text-sm text-slate-500 mt-1">
            Review and manage self-healing pull requests
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
            ghConnected
              ? "bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20"
              : "bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/20"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${ghConnected ? "bg-emerald-400" : "bg-amber-400"}`} />
            {ghConnected ? "GitHub Connected" : "GitHub Not Connected"}
          </span>
        </div>
      </div>

      {/* Healing Summary */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 p-3 rounded-xl bg-emerald-500/5 ring-1 ring-emerald-500/20 text-center">
          <div className="text-xl font-bold text-emerald-400">{successEvents.length}</div>
          <div className="text-xs text-emerald-400/70">Healed Selectors</div>
        </div>
        <div className="flex-1 p-3 rounded-xl bg-blue-500/5 ring-1 ring-blue-500/20 text-center">
          <div className="text-xl font-bold text-blue-400">{prs.length}</div>
          <div className="text-xs text-blue-400/70">Open PRs</div>
        </div>
        <div className="flex-1 p-3 rounded-xl bg-slate-500/5 ring-1 ring-slate-500/20 text-center">
          <div className="text-xl font-bold text-slate-400">{runId.slice(0, 8)}</div>
          <div className="text-xs text-slate-400/70">Run ID</div>
        </div>
      </div>

      {/* GitHub PRs */}
      {ghConnected && prs.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-slate-400 mb-3">Self-Healing Pull Requests</h4>
          <div className="space-y-2">
            {prs.map((pr) => (
              <div key={pr.number} className="p-3 rounded-xl border border-surface-700 bg-surface-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-blue-400">#{pr.number}</span>
                  <span className="text-sm text-slate-300">{pr.title}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePRAction(pr.number, "approve")}
                    disabled={prActions[pr.number] === "loading"}
                    className="px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20 hover:bg-emerald-500/20 transition-colors disabled:opacity-40"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handlePRAction(pr.number, "merge")}
                    disabled={prActions[pr.number] === "loading"}
                    className="px-3 py-1 text-xs font-semibold rounded-lg bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20 hover:bg-blue-500/20 transition-colors disabled:opacity-40"
                  >
                    Merge
                  </button>
                  <button
                    onClick={() => handlePRAction(pr.number, "close")}
                    disabled={prActions[pr.number] === "loading"}
                    className="px-3 py-1 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 ring-1 ring-red-500/20 hover:bg-red-500/20 transition-colors disabled:opacity-40"
                  >
                    Close
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {ghConnected && prs.length === 0 && (
        <div className="mb-6 p-4 rounded-xl bg-surface-700/30 text-center">
          <p className="text-sm text-slate-500">No self-healing PRs found. Run the pipeline to generate one.</p>
        </div>
      )}

      {!ghConnected && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/5 ring-1 ring-amber-500/20">
          <p className="text-sm text-amber-400 mb-2 font-semibold">GitHub CLI not connected</p>
          <p className="text-xs text-slate-400">
            Run <code className="px-1.5 py-0.5 bg-surface-700 rounded text-emerald-400">gh auth login</code> to
            connect GitHub. Once connected, this panel will show real PRs created by the pipeline and let you
            approve/merge them directly.
          </p>
        </div>
      )}

      {/* Healed Selectors Preview */}
      {successEvents.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-slate-400 mb-3">Healed Selectors (this run)</h4>
          <div className="space-y-2 max-h-[240px] overflow-y-auto">
            {successEvents.map((event) => (
              <div key={event.id} className="p-3 rounded-xl border border-surface-700 bg-surface-800">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs text-slate-400">{event.testName}</span>
                  <span className="text-xs text-slate-500">{event.durationMs}ms</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block mb-1">Broken</span>
                    <code className="px-2 py-1 bg-red-500/10 text-red-400 rounded font-mono ring-1 ring-red-500/20">
                      {event.originalSelector}
                    </code>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-1">Repaired</span>
                    <code className="px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded font-mono ring-1 ring-emerald-500/20">
                      {event.healedSelector}
                    </code>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Log */}
      {actionLog.length > 0 && (
        <div className="mt-4 pt-4 border-t border-surface-700">
          <h4 className="text-xs font-semibold text-slate-500 mb-2">Action Log</h4>
          {actionLog.map((log, i) => (
            <p key={i} className="text-xs text-slate-500 font-mono">{log}</p>
          ))}
        </div>
      )}
    </div>
  );
}
