"use client";

interface StabilityChartProps {
  passed: number;
  healed: number;
  failed: number;
  total: number;
}

export function StabilityChart({ passed, healed, failed, total }: StabilityChartProps) {
  if (total === 0) {
    return (
      <div className="glass-card p-6">
        <h3 className="text-lg font-bold mb-4">Test Stability Breakdown</h3>
        <div className="text-slate-500 text-sm text-center py-8">No test data available</div>
      </div>
    );
  }

  const passedPct = (passed / total) * 100;
  const healedPct = (healed / total) * 100;
  const failedPct = (failed / total) * 100;

  const segments = [
    { label: "Passed", pct: passedPct, count: passed, color: "bg-emerald-400", text: "text-emerald-400", ring: "ring-emerald-500/20" },
    { label: "Self-Healed", pct: healedPct, count: healed, color: "bg-amber-400", text: "text-amber-400", ring: "ring-amber-500/20" },
    { label: "Failed", pct: failedPct, count: failed, color: "bg-red-400", text: "text-red-400", ring: "ring-red-500/20" },
  ];

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const svgSegments = segments
    .filter((s) => s.pct > 0)
    .map((segment) => {
      const dashLength = (segment.pct / 100) * circumference;
      const dashOffset = circumference - cumulativeOffset;
      cumulativeOffset += dashLength;
      const colorMap: Record<string, string> = {
        "bg-emerald-400": "#34d399",
        "bg-amber-400": "#fbbf24",
        "bg-red-400": "#f87171",
      };
      return { ...segment, dashLength, dashOffset, strokeColor: colorMap[segment.color] || "#64748b" };
    });

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-bold mb-6">Test Stability Breakdown</h3>

      <div className="flex items-center gap-8">
        <div className="relative flex-shrink-0">
          <svg width="200" height="200" viewBox="0 0 200 200">
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#334155"
              strokeWidth="20"
            />
            {svgSegments.map((seg, i) => (
              <circle
                key={i}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={seg.strokeColor}
                strokeWidth="20"
                strokeDasharray={`${seg.dashLength} ${circumference - seg.dashLength}`}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="round"
                transform="rotate(-90 100 100)"
                className="transition-all duration-700"
              />
            ))}
            <text x="100" y="92" textAnchor="middle" fill="#f1f5f9" fontSize="28" fontWeight="700">
              {total}
            </text>
            <text x="100" y="115" textAnchor="middle" fill="#94a3b8" fontSize="12">
              Total Tests
            </text>
          </svg>
        </div>

        <div className="flex-1 space-y-4">
          {segments.map((segment) => (
            <div key={segment.label} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${segment.color}`} />
                <span className="text-sm text-slate-300">{segment.label}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-bold ${segment.text}`}>{segment.count}</span>
                <span className={`text-xs font-mono px-2 py-0.5 rounded-full bg-surface-700 ${segment.text}`}>
                  {segment.pct.toFixed(0)}%
                </span>
              </div>
            </div>
          ))}

          <div className="pt-3 mt-3 border-t border-surface-700">
            <div className="h-3 bg-surface-700 rounded-full overflow-hidden flex">
              {segments
                .filter((s) => s.pct > 0)
                .map((segment) => (
                  <div
                    key={segment.label}
                    className={`${segment.color} transition-all duration-700`}
                    style={{ width: `${segment.pct}%` }}
                  />
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
