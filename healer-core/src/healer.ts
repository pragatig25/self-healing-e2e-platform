import type { Page, Locator } from "@playwright/test";
import { randomUUID } from "crypto";
import { getBlueprint, upsertBlueprint } from "./blueprint-cache";
import { healSelector } from "./llm-client";
import { HealingReporter } from "./reporter";
import type { HealingEvent, SelectorBlueprint } from "./types";

export class SelfHealingLocator {
  private page: Page;
  private reporter: HealingReporter;

  constructor(page: Page, reporter: HealingReporter) {
    this.page = page;
    this.reporter = reporter;
  }

  async locate(
    selector: string,
    blueprintKey: string,
    opts: { containerSelector?: string; timeout?: number } = {}
  ): Promise<Locator> {
    const { containerSelector = "body", timeout = 5000 } = opts;

    const locator = this.page.locator(selector);

    try {
      await locator.waitFor({ state: "visible", timeout });
      await this.cacheBlueprint(blueprintKey, selector, locator);
      this.reporter.recordPass();
      return locator;
    } catch {
      console.log(`[healer] Selector failed: "${selector}" — initiating self-heal`);
      return this.heal(selector, blueprintKey, containerSelector);
    }
  }

  private async heal(
    originalSelector: string,
    blueprintKey: string,
    containerSelector: string
  ): Promise<Locator> {
    const startTime = Date.now();

    const containerHtml = await this.page.locator(containerSelector).innerHTML();

    const { result, tokenUsage } = await healSelector(originalSelector, containerHtml);

    const event: HealingEvent = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      testName: blueprintKey,
      originalSelector,
      healedSelector: result.selector,
      confidence: result.confidence,
      reasoning: result.reasoning,
      status: "failed",
      durationMs: Date.now() - startTime,
      tokenUsage,
    };

    if (!result.healed || !result.selector) {
      console.log(`[healer] LLM could not heal: ${result.reasoning}`);
      this.reporter.recordHeal(event);
      throw new Error(`Self-healing failed for "${originalSelector}": ${result.reasoning}`);
    }

    const healedLocator = this.page.locator(result.selector);
    try {
      await healedLocator.waitFor({ state: "visible", timeout: 5000 });
      event.status = "success";
      console.log(
        `[healer] Healed "${originalSelector}" -> "${result.selector}" (confidence: ${result.confidence})`
      );
      this.reporter.recordHeal(event);
      return healedLocator;
    } catch {
      console.log(`[healer] Healed selector "${result.selector}" also failed validation`);
      this.reporter.recordHeal(event);
      throw new Error(
        `Healed selector "${result.selector}" did not match any visible element`
      );
    }
  }

  private async cacheBlueprint(
    key: string,
    selector: string,
    locator: Locator
  ): Promise<void> {
    try {
      const info = await locator.evaluate((el) => {
        const attrs: Record<string, string> = {};
        for (const attr of el.attributes) {
          attrs[attr.name] = attr.value;
        }
        const parent = el.parentElement;
        let parentSel = "body";
        if (parent) {
          const tag = parent.tagName.toLowerCase();
          const id = parent.id ? `#${parent.id}` : "";
          const cls = parent.className
            ? `.${parent.className.split(" ").filter(Boolean).join(".")}`
            : "";
          parentSel = `${tag}${id}${cls}`;
        }
        return {
          tagName: el.tagName.toLowerCase(),
          innerText: el.textContent?.trim() ?? "",
          attributes: attrs,
          parentSelector: parentSel,
        };
      });

      const { tagName, innerText, attributes, parentSelector } = info;

      const blueprint: SelectorBlueprint = {
        testName: key,
        elementRole: tagName === "button" ? "submit" : "input",
        selector,
        tagName,
        innerText,
        attributes,
        parentSelector,
        timestamp: new Date().toISOString(),
      };

      upsertBlueprint(key, blueprint);
    } catch {
      // Non-critical — caching failure should not block tests
    }
  }
}
