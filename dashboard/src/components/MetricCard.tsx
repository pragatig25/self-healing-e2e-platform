"use client";

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  trend?: { value: string; positive: boolean };
  glowClass?: string;
}

export function MetricCard({ title, value, subtitle, icon, trend, glowClass = "" }: MetricCardProps) {
  return (
    <div className={`glass-card p-6 ${glowClass} transition-all hover:scale-[1.02]`}>
      <div className="flex items-start justify-between mb-4">
        <div className="p-3 rounded-xl bg-surface-700/50">{icon}</div>
        {trend && (
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${
              trend.positive
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-red-500/10 text-red-400"
            }`}
          >
            {trend.positive ? "+" : ""}
            {trend.value}
          </span>
        )}
      </div>
      <div className="text-3xl font-bold tracking-tight mb-1">{value}</div>
      <div className="text-sm font-semibold text-slate-300 mb-0.5">{title}</div>
      <div className="text-xs text-slate-500">{subtitle}</div>
    </div>
  );
}
