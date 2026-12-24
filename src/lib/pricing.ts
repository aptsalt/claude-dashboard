/**
 * Claude API list prices in USD per million tokens (5-minute cache writes).
 * Source: https://platform.claude.com/docs/en/about-claude/pricing (checked 2026-12-24).
 * Haiku 5.5 charges more for prompts over 100,000 tokens; aggregated usage
 * cannot tell prompt sizes apart, so the lower tier is used here.
 * Older models stay listed because historical usage data references them.
 */
export type ModelFamily = "opus" | "sonnet" | "haiku" | "fable";

export interface ModelPrice {
  family: ModelFamily;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

export const MODEL_PRICING: Record<string, ModelPrice> = {
  "claude-fable-5-2": { family: "fable", input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 },
  "claude-opus-5-6": { family: "opus", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-6": { family: "sonnet", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { family: "haiku", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  "claude-opus-4-6": { family: "opus", input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  "claude-sonnet-4-6": { family: "sonnet", input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  "claude-sonnet-4-20250514": { family: "sonnet", input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  "claude-haiku-4-5-20251001": { family: "haiku", input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 },
};

/** Sums one family's tokens in a { modelId: tokens } record, optionally priced at each model's output rate. */
export function familyTotals(tokensByModel: Record<string, number>, family: ModelFamily) {
  let tokens = 0;
  let outputRateCost = 0;
  for (const [model, count] of Object.entries(tokensByModel)) {
    const price = MODEL_PRICING[model];
    if (price?.family !== family) continue;
    tokens += count;
    outputRateCost += (count * price.output) / 1_000_000;
  }
  return { tokens, outputRateCost };
}
