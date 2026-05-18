export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: number;
}

export interface HealingEvent {
  id: string;
  timestamp: string;
  testName: string;
  originalSelector: string;
  healedSelector: string;
  confidence: number;
  reasoning: string;
  status: "success" | "failed";
  durationMs: number;
  tokenUsage: TokenUsage;
}

export interface HealingMetrics {
  healingRate: number;
  avgConfidence: number;
  totalTokens: number;
  totalCost: number;
  avgHealTimeMs: number;
}

export interface HealingReport {
  runId: string;
  startedAt: string;
  completedAt: string;
  targetUrl: string;
  totalTests: number;
  passed: number;
  healed: number;
  failed: number;
  events: HealingEvent[];
  metrics: HealingMetrics;
}
