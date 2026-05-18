export interface SelectorBlueprint {
  testName: string;
  elementRole: string;
  selector: string;
  tagName: string;
  innerText: string;
  attributes: Record<string, string>;
  parentSelector: string;
  timestamp: string;
}

export interface BlueprintCache {
  version: string;
  createdAt: string;
  blueprints: Record<string, SelectorBlueprint>;
}

export interface HealingResult {
  healed: boolean;
  selector: string;
  confidence: number;
  reasoning: string;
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
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedCost: number;
  };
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
  metrics: {
    healingRate: number;
    avgConfidence: number;
    totalTokens: number;
    totalCost: number;
    avgHealTimeMs: number;
  };
}
