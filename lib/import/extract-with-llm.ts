// v2 Import fallback: extract a recipe from arbitrary text using Claude, when
// schema.org JSON-LD parsing finds nothing (e.g. a site with no structured data,
// or recipe text the user pasted from a page our server can't fetch).
//
// Runs server-side only (uses ANTHROPIC_API_KEY). Degrades gracefully: with no
// API key, or on any API/parse error, returns null so callers fall back to
// Manual entry — the app never hard-depends on the LLM.

import Anthropic from "@anthropic-ai/sdk";
import type { ParsedRecipe } from "./parse-recipe";

// Structured-output schema — guarantees valid JSON in this exact shape.
const RECIPE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    is_recipe: {
      type: "boolean",
      description: "true only if the text contains an actual cooking recipe",
    },
    title: { type: "string", description: "recipe title, or empty if unknown" },
    servings: { type: "string", description: "e.g. '4' or 'Makes 12'; empty if unknown" },
    total_time: { type: "string", description: "e.g. '45 min'; empty if unknown" },
    ingredients: {
      type: "array",
      items: { type: "string" },
      description: "each ingredient line, verbatim as written",
    },
    steps: {
      type: "array",
      items: { type: "string" },
      description: "each instruction step, in order",
    },
  },
  required: ["is_recipe", "title", "servings", "total_time", "ingredients", "steps"],
} as const;

const SYSTEM = `You extract a single cooking recipe from text the user provides (a web page's visible text, or recipe content pasted from elsewhere).
Return the title, servings, total time, the ingredient lines verbatim, and the ordered preparation steps.
Preserve ingredient quantities and wording exactly. Do not invent fields you can't find — leave them empty.
If the text is not a cooking recipe, set is_recipe to false and leave the other fields empty.`;

export async function extractRecipeWithClaude(
  content: string,
): Promise<ParsedRecipe | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || !content.trim()) return null;

  const client = new Anthropic({ apiKey });
  // Cap input so token cost stays bounded on large pages.
  const input = content.slice(0, 24_000);

  try {
    const message = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 4096,
      thinking: { type: "disabled" },
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: RECIPE_SCHEMA },
      },
      system: SYSTEM,
      messages: [{ role: "user", content: input }],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") return null;

    const data = JSON.parse(textBlock.text) as {
      is_recipe?: boolean;
      title?: string;
      servings?: string;
      total_time?: string;
      ingredients?: string[];
      steps?: string[];
    };

    const title = (data.title ?? "").trim();
    if (!data.is_recipe || !title) return null;

    const ingredients = (data.ingredients ?? [])
      .map((s) => s.trim())
      .filter(Boolean)
      .map((raw) => ({ raw }));
    const steps = (data.steps ?? []).map((s) => s.trim()).filter(Boolean);
    if (ingredients.length === 0 && steps.length === 0) return null;

    const clean = (s: string | undefined) => {
      const t = (s ?? "").trim();
      return t.length > 0 ? t : null;
    };

    return {
      title,
      image_url: null,
      servings: clean(data.servings),
      total_time: clean(data.total_time),
      ingredients,
      steps,
    };
  } catch {
    // No key, refusal, rate limit, malformed JSON — fall back to Manual entry.
    return null;
  }
}
