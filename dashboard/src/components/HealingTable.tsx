"use client";

import type { HealingEvent } from "@/lib/types";

interface HealingTableProps {
  events: HealingEvent[];
  onApprove?: (eventId: string) => void;
}

export function HealingTable({ events, onApprove }: HealingTableProps) {
  if (events.length === 0) {
    return (
      <div className="glass-card p-8 text-center">
        <div className="text-slate-500 text-sm">No healing events recorded yet</div>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-6 border-b border-surface-700">
        <h2 className="text-lg font-bold">Healing Event Log</h2>
        <p className="text-sm text-slate-500 mt-1">
          Side-by-side comparison of broken and repaired selectors
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-700 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 text-left font-semibold">Status</th>
              <th className="px-6 py-4 text-left font-semibold">Test</th>
              <th className="px-6 py-4 text-left font-semibold">Original Selector</th>
              <th className="px-6 py-4 text-left font-semibold">Healed Selector</th>
              <th className="px-6 py-4 text-left font-semibold">Confidence</th>
              <th className="px-6 py-4 text-left font-semibold">AI Reasoning</th>
              <th className="px-6 py-4 text-left font-semibold">Duration</th>
              <th className="px-6 py-4 text-left font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-700">
            {events.map((event) => (
              <tr
                key={event.id}
                className="hover:bg-surface-700/30 transition-colors"
              >
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      event.status === "success"
                        ? "bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20"
                        : "bg-red-500/10 text-red-400 ring-1 ring-red-500/20"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        event.status === "success" ? "bg-emerald-400" : "bg-red-400"
                      }`}
                    />
                    {event.status === "success" ? "Healed" : "Failed"}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <span className="font-mono text-xs text-slate-300">
                    {event.testName}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <code className="px-2 py-1 bg-red-500/10 text-red-400 rounded text-xs font-mono ring-1 ring-red-500/20">
                    {event.originalSelector}
                  </code>
                </td>

                <td className="px-6 py-4">
                  <code className="px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded text-xs font-mono ring-1 ring-emerald-500/20">
                    {event.healedSelector || "—"}
                  </code>
                </td>

                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-surface-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          event.confidence >= 0.9
                            ? "bg-emerald-400"
                            : event.confidence >= 0.7
                              ? "bg-amber-400"
                              : "bg-red-400"
                        }`}
                        style={{ width: `${event.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {(event.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </td>

                <td className="px-6 py-4 max-w-xs">
                  <p className="text-xs text-slate-400 truncate" title={event.reasoning}>
                    {event.reasoning}
                  </p>
                </td>

                <td className="px-6 py-4">
                  <span className="text-xs text-slate-500 font-mono">
                    {event.durationMs}ms
                  </span>
                </td>

                <td className="px-6 py-4">
                  {event.status === "success" && onApprove ? (
                    <button
                      onClick={() => onApprove(event.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20 hover:bg-blue-500/20 transition-colors"
                    >
                      Approve Fix
                    </button>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
