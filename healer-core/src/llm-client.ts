import Anthropic from "@anthropic-ai/sdk";
import type { HealingResult } from "./types";

const SYSTEM_PROMPT = `You are an expert QA automation engineer analyzing a broken CSS/HTML selector.
A Playwright E2E test failed because the original selector no longer matches any element on the page.
Your job is to analyze the current HTML and produce a new, working CSS selector.

Rules:
1. The new selector MUST match exactly ONE element in the provided HTML.
2. Prefer selectors based on: text content > role/type attributes > class names > structural position.
3. Avoid fragile selectors that depend on deep nesting or index positions.
4. The confidence score (0-1) should reflect how certain you are this is the correct and unique match.

Respond with ONLY this JSON object, no markdown fences, no extra text:
{"healed": true, "selector": "<new-css-selector>", "confidence": <0-1>, "reasoning": "<one-line explanation>"}

If you cannot determine a reliable replacement, respond:
{"healed": false, "selector": "", "confidence": 0, "reasoning": "<why it failed>"}`;

function buildUserPrompt(originalSelector: string, currentHtml: string): string {
  return `Original Selector (no longer works): \`${originalSelector}\`

Current HTML of the Container:
\`\`\`html
${currentHtml}
\`\`\`

Provide the replacement selector as a JSON object.`;
}

async function healWithAnthropic(
  originalSelector: string,
  currentHtml: string
): Promise<{ result: HealingResult; tokenUsage: { promptTokens: number; completionTokens: number; totalTokens: number; estimatedCost: number } }> {
  const apiKey = process.env.ANTHROPIC_API_KEY || process.env.LLM_API_KEY;
  if (!apiKey) throw new Error("No API key found");

  const client = new Anthropic({ apiKey });
  const startTime = Date.now();

  const response = await client.messages.create({
    model: process.env.LLM_MODEL || "claude-sonnet-4-6",
    max_tokens: 512,
    temperature: 0.1,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(originalSelector, currentHtml) }],
  });

  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const result: HealingResult = JSON.parse(cleaned);

  const promptTokens = response.usage.input_tokens;
  const completionTokens = response.usage.output_tokens;
  const totalTokens = promptTokens + completionTokens;
  const estimatedCost = promptTokens * 0.000003 + completionTokens * 0.000015;

  return { result, tokenUsage: { promptTokens, completionTokens, totalTokens, estimatedCost } };
}

async function healWithGemini(
  originalSelector: string,
  currentHtml: string
): Promise<{ result: HealingResult; tokenUsage: { promptTokens: number; completionTokens: number; totalTokens: number; estimatedCost: number } }> {
  const { GoogleGenAI } = await import("@google/genai");
  const apiKey = process.env.GOOGLE_API_KEY || process.env.LLM_API_KEY;
  if (!apiKey) throw new Error("No Google API key found");

  const client = new GoogleGenAI({ apiKey });
  const prompt = `${SYSTEM_PROMPT}\n\n${buildUserPrompt(originalSelector, currentHtml)}`;

  const response = await client.models.generateContent({
    model: "gemini-2.0-flash",
    contents: prompt,
    config: { temperature: 0.1, maxOutputTokens: 512 },
  });

  const text = response.text?.trim() ?? "";
  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const result: HealingResult = JSON.parse(cleaned);

  const promptTokens = response.usageMetadata?.promptTokenCount ?? 0;
  const completionTokens = response.usageMetadata?.candidatesTokenCount ?? 0;
  const totalTokens = promptTokens + completionTokens;
  const estimatedCost = totalTokens * 0.000001;

  return { result, tokenUsage: { promptTokens, completionTokens, totalTokens, estimatedCost } };
}

function healWithMock(
  originalSelector: string,
  currentHtml: string
): { result: HealingResult; tokenUsage: { promptTokens: number; completionTokens: number; totalTokens: number; estimatedCost: number } } {
  const selectorMap: Record<string, { selector: string; reasoning: string }> = {
    "#login-submit-btn": {
      selector: "button.auth-submit-global-v2",
      reasoning: "ID removed in v2 refactor; matched by unique class auth-submit-global-v2 on submit button",
    },
    "#email-input": {
      selector: "input[type='email'][name='email']",
      reasoning: "ID removed; matched by type=email and name=email attributes unique in form",
    },
    "#password-input": {
      selector: "input[type='password'][name='password']",
      reasoning: "ID removed; matched by type=password and name=password attributes unique in form",
    },
    "#remember-me": {
      selector: "input.persist-session-toggle[type='checkbox']",
      reasoning: "ID removed; matched by class persist-session-toggle as only checkbox in form",
    },
    "#login-form": {
      selector: "[data-form-id='auth-form-main']",
      reasoning: "Form ID removed; matched by data-form-id attribute in v2",
    },
  };

  const mapping = selectorMap[originalSelector];
  if (mapping) {
    return {
      result: {
        healed: true,
        selector: mapping.selector,
        confidence: 0.95,
        reasoning: `[MOCK] ${mapping.reasoning}`,
      },
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, estimatedCost: 0 },
    };
  }

  return {
    result: { healed: false, selector: "", confidence: 0, reasoning: "[MOCK] No mapping found for selector" },
    tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, estimatedCost: 0 },
  };
}

export async function healSelector(
  originalSelector: string,
  currentHtml: string
): Promise<{ result: HealingResult; tokenUsage: { promptTokens: number; completionTokens: number; totalTokens: number; estimatedCost: number } }> {
  const provider = process.env.LLM_PROVIDER || "auto";

  if (provider === "mock") {
    console.log(`[llm] Using mock provider for: ${originalSelector}`);
    return healWithMock(originalSelector, currentHtml);
  }

  if (provider === "anthropic" || (provider === "auto" && (process.env.ANTHROPIC_API_KEY || process.env.LLM_API_KEY))) {
    try {
      console.log(`[llm] Using Anthropic Claude for: ${originalSelector}`);
      return await healWithAnthropic(originalSelector, currentHtml);
    } catch (err) {
      console.log(`[llm] Anthropic failed, falling back: ${err}`);
    }
  }

  if (provider === "google" || provider === "auto") {
    try {
      console.log(`[llm] Using Google Gemini for: ${originalSelector}`);
      return await healWithGemini(originalSelector, currentHtml);
    } catch (err) {
      console.log(`[llm] Google failed, falling back to mock: ${err}`);
    }
  }

  console.log(`[llm] All providers failed, using mock fallback for: ${originalSelector}`);
  return healWithMock(originalSelector, currentHtml);
}
