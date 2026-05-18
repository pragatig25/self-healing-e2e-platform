"use client";

import { useState, useEffect, useCallback } from "react";
import type { HealingReport } from "@/lib/types";
import { MetricCard } from "@/components/MetricCard";
import { HealingTable } from "@/components/HealingTable";
import { StabilityChart } from "@/components/StabilityChart";
import { PRApprovalPanel } from "@/components/PRApprovalPanel";

export default function DashboardPage() {
  const [report, setReport] = useState<HealingReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    try {
      const res = await fetch("/api/report");
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to load report");
        setReport(null);
        return;
      }
      const data: HealingReport = await res.json();
      setReport(data);
      setError(null);
      setLastRefresh(new Date().toLocaleTimeString());
    } catch {
      setError("Cannot connect to API. Is the server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport();
    const interval = setInterval(fetchReport, 10_000);
    return () => clearInterval(interval);
  }, [fetchReport]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading healing report...</p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-card p-8 max-w-lg text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <h2 className="text-lg font-bold mb-2">No Healing Report Found</h2>
          <p className="text-sm text-slate-400 mb-6">{error || "Run the self-healing test suite to generate a report."}</p>
          <div className="text-left bg-surface-900 rounded-xl p-4 font-mono text-xs text-slate-400">
            <p className="text-slate-500 mb-2"># Run tests to generate a report:</p>
            <p className="text-emerald-400">npm run heal</p>
            <p className="text-slate-500 mt-3 mb-2"># Or manually:</p>
            <p className="text-emerald-400">cd healer-core</p>
            <p className="text-emerald-400">LLM_PROVIDER=mock TARGET_URL=http://localhost:3001 npx playwright test</p>
          </div>
          <button onClick={fetchReport} className="mt-6 px-6 py-2 text-sm font-medium rounded-xl bg-blue-500 text-white hover:bg-blue-600 transition-colors">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { metrics } = report;

  return (
    <div className="min-h-screen p-6 lg:p-10 max-w-[1440px] mx-auto">
      <header className="flex items-center justify-between mb-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Self-Healing E2E</h1>
            <span className="text-xs font-mono px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">LIVE</span>
          </div>
          <p className="text-sm text-slate-500 ml-[52px]">
            Autonomous test repair metrics &middot; Last refresh: {lastRefresh} &middot; Auto-refreshing every 10s
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchReport}
            className="px-4 py-2 text-sm font-medium rounded-xl bg-surface-800 border border-surface-700 text-slate-300 hover:bg-surface-700 transition-colors"
          >
            Refresh Now
          </button>
          <a
            href={report.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 text-sm font-medium rounded-xl bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20 hover:bg-blue-500/20 transition-colors"
          >
            Open Target App
          </a>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <MetricCard
          title="Total Tests"
          value={report.totalTests.toString()}
          subtitle="Across all test suites"
          glowClass="glow-blue"
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>}
        />
        <MetricCard
          title="Healing Rate"
          value={`${(metrics.healingRate * 100).toFixed(0)}%`}
          subtitle="Tests autonomously repaired"
          glowClass="glow-green"
          trend={{ value: `${report.healed} healed`, positive: true }}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>}
        />
        <MetricCard
          title="Avg Confidence"
          value={`${(metrics.avgConfidence * 100).toFixed(0)}%`}
          subtitle="LLM repair certainty"
          glowClass="glow-purple"
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
        />
        <MetricCard
          title="Token Usage"
          value={metrics.totalTokens.toLocaleString()}
          subtitle="Total LLM tokens consumed"
          glowClass="glow-amber"
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>}
        />
        <MetricCard
          title="Estimated Cost"
          value={`$${metrics.totalCost.toFixed(4)}`}
          subtitle="API cost this run"
          glowClass="glow-red"
          trend={{ value: `${metrics.avgHealTimeMs.toFixed(0)}ms avg`, positive: metrics.avgHealTimeMs < 3000 }}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <StabilityChart passed={report.passed} healed={report.healed} failed={report.failed} total={report.totalTests} />
        <PRApprovalPanel events={report.events} runId={report.runId} />
      </div>

      <HealingTable events={report.events} />

      <footer className="mt-10 text-center text-xs text-slate-600 pb-6">
        Self-Healing E2E Platform &middot; Powered by Playwright + LLM &middot; Run ID: {report.runId}
      </footer>
    </div>
  );
}
