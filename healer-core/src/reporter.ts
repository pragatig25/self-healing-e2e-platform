import fs from "fs";
import path from "path";
import type { HealingEvent, HealingReport } from "./types";
import { randomUUID } from "crypto";

const REPORTS_DIR = path.resolve(__dirname, "..", "reports");

export class HealingReporter {
  private events: HealingEvent[] = [];
  private startedAt: string;
  private runId: string;
  private targetUrl: string;
  private totalTests = 0;
  private passed = 0;
  private healed = 0;
  private failed = 0;

  constructor(targetUrl: string) {
    this.runId = randomUUID();
    this.startedAt = new Date().toISOString();
    this.targetUrl = targetUrl;
  }

  recordPass(): void {
    this.totalTests++;
    this.passed++;
  }

  recordHeal(event: HealingEvent): void {
    this.totalTests++;
    if (event.status === "success") {
      this.healed++;
    } else {
      this.failed++;
    }
    this.events.push(event);
  }

  recordFail(): void {
    this.totalTests++;
    this.failed++;
  }

  generate(): HealingReport {
    const successfulHeals = this.events.filter((e) => e.status === "success");
    const avgConfidence =
      successfulHeals.length > 0
        ? successfulHeals.reduce((sum, e) => sum + e.confidence, 0) / successfulHeals.length
        : 0;
    const totalTokens = this.events.reduce((sum, e) => sum + e.tokenUsage.totalTokens, 0);
    const totalCost = this.events.reduce((sum, e) => sum + e.tokenUsage.estimatedCost, 0);
    const avgHealTimeMs =
      this.events.length > 0
        ? this.events.reduce((sum, e) => sum + e.durationMs, 0) / this.events.length
        : 0;

    return {
      runId: this.runId,
      startedAt: this.startedAt,
      completedAt: new Date().toISOString(),
      targetUrl: this.targetUrl,
      totalTests: this.totalTests,
      passed: this.passed,
      healed: this.healed,
      failed: this.failed,
      events: this.events,
      metrics: {
        healingRate: this.totalTests > 0 ? this.healed / this.totalTests : 0,
        avgConfidence,
        totalTokens,
        totalCost,
        avgHealTimeMs,
      },
    };
  }

  async save(): Promise<string> {
    const report = this.generate();
    if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR, { recursive: true });

    const reportPath = path.join(REPORTS_DIR, "healing-report.json");
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf-8");

    const historyPath = path.join(REPORTS_DIR, `healing-report-${this.runId}.json`);
    fs.writeFileSync(historyPath, JSON.stringify(report, null, 2), "utf-8");

    return reportPath;
  }
}
