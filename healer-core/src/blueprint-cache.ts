import fs from "fs";
import path from "path";
import type { BlueprintCache, SelectorBlueprint } from "./types";

const CACHE_PATH = path.resolve(__dirname, "..", "reports", "blueprint-cache.json");

export function loadCache(): BlueprintCache | null {
  if (!fs.existsSync(CACHE_PATH)) return null;
  const raw = fs.readFileSync(CACHE_PATH, "utf-8");
  return JSON.parse(raw) as BlueprintCache;
}

export function saveCache(cache: BlueprintCache): void {
  const dir = path.dirname(CACHE_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), "utf-8");
}

export function upsertBlueprint(key: string, blueprint: SelectorBlueprint): void {
  let cache = loadCache();
  if (!cache) {
    cache = {
      version: "1.0.0",
      createdAt: new Date().toISOString(),
      blueprints: {},
    };
  }
  cache.blueprints[key] = blueprint;
  saveCache(cache);
}

export function getBlueprint(key: string): SelectorBlueprint | null {
  const cache = loadCache();
  if (!cache) return null;
  return cache.blueprints[key] ?? null;
}
