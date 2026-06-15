/* eslint-disable @typescript-eslint/no-explicit-any */
// Pure parser: raw HTML → a recipe extracted from schema.org Recipe JSON-LD.
// Kept side-effect-free so it can be unit-tested against HTML fixtures
// (see PRD "Testing Decisions"). Returns null when no usable Recipe is found.

import type { Ingredient } from "@/lib/recipe";

export type ParsedRecipe = {
  title: string;
  image_url: string | null;
  servings: string | null;
  total_time: string | null;
  ingredients: Ingredient[];
  steps: string[];
};

// --- text helpers -----------------------------------------------------------

function stripHtml(s: string): string {
  return s.replace(/<[^>]*>/g, "");
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function clean(s: unknown): string {
  return decodeEntities(stripHtml(String(s ?? "")))
    .replace(/\s+/g, " ")
    .trim();
}

// --- JSON-LD extraction ------------------------------------------------------

function extractJsonLdBlocks(html: string): unknown[] {
  const blocks: unknown[] = [];
  const re =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      blocks.push(JSON.parse(m[1].trim()));
    } catch {
      // Skip malformed JSON-LD blocks rather than failing the whole import.
    }
  }
  return blocks;
}

function isRecipeNode(node: any): boolean {
  const t = node?.["@type"];
  if (!t) return false;
  return Array.isArray(t) ? t.includes("Recipe") : t === "Recipe";
}

// Walk objects / arrays / @graph to find the first Recipe node.
function findRecipeNode(data: unknown): any | null {
  const stack: any[] = [data];
  while (stack.length) {
    const cur = stack.pop();
    if (Array.isArray(cur)) {
      for (const item of cur) stack.push(item);
    } else if (cur && typeof cur === "object") {
      if (isRecipeNode(cur)) return cur;
      if (Array.isArray(cur["@graph"])) {
        for (const item of cur["@graph"]) stack.push(item);
      }
    }
  }
  return null;
}

// --- field mappers -----------------------------------------------------------

function firstImageUrl(image: any): string | null {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (Array.isArray(image)) {
    for (const i of image) {
      const u = firstImageUrl(i);
      if (u) return u;
    }
    return null;
  }
  if (typeof image === "object") return typeof image.url === "string" ? image.url : null;
  return null;
}

function toYield(y: any): string | null {
  if (y == null) return null;
  if (Array.isArray(y)) return toYield(y.find((v) => v != null));
  const s = String(y).trim();
  return s.length > 0 ? s : null;
}

function isoToMinutes(iso: unknown): number {
  if (typeof iso !== "string") return 0;
  const m = iso.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/);
  if (!m) return 0;
  return (+(m[1] || 0)) * 1440 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
}

function minutesToText(min: number): string | null {
  if (min <= 0) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  const parts: string[] = [];
  if (h) parts.push(`${h} hr`);
  if (m) parts.push(`${m} min`);
  return parts.join(" ");
}

function toTotalTime(node: any): string | null {
  const total = isoToMinutes(node.totalTime);
  if (total > 0) return minutesToText(total);
  const sum = isoToMinutes(node.prepTime) + isoToMinutes(node.cookTime);
  return minutesToText(sum);
}

function toIngredients(ing: any): Ingredient[] {
  if (!ing) return [];
  const arr = Array.isArray(ing) ? ing : [ing];
  return arr
    .map((x) => clean(x))
    .filter(Boolean)
    .map((raw) => ({ raw }));
}

function toSteps(instr: any): string[] {
  if (!instr) return [];
  if (typeof instr === "string") {
    return instr.split(/\r?\n/).map(clean).filter(Boolean);
  }
  if (Array.isArray(instr)) {
    const out: string[] = [];
    for (const el of instr) {
      if (typeof el === "string") {
        const c = clean(el);
        if (c) out.push(c);
      } else if (el && typeof el === "object") {
        if (el["@type"] === "HowToSection" && el.itemListElement) {
          out.push(...toSteps(el.itemListElement));
        } else {
          const c = clean(el.text ?? el.name);
          if (c) out.push(c);
        }
      }
    }
    return out;
  }
  if (typeof instr === "object" && instr.itemListElement) {
    return toSteps(instr.itemListElement);
  }
  return [];
}

// --- entry point -------------------------------------------------------------

export function parseRecipeFromHtml(html: string): ParsedRecipe | null {
  for (const block of extractJsonLdBlocks(html)) {
    const node = findRecipeNode(block);
    if (!node) continue;

    const title = clean(node.name);
    const ingredients = toIngredients(node.recipeIngredient ?? node.ingredients);
    const steps = toSteps(node.recipeInstructions);

    // Count it as a hit only with a title and some actual content.
    if (title && (ingredients.length > 0 || steps.length > 0)) {
      return {
        title,
        image_url: firstImageUrl(node.image),
        servings: toYield(node.recipeYield),
        total_time: toTotalTime(node),
        ingredients,
        steps,
      };
    }
  }
  return null;
}

// Best-effort fallback when there's no usable Recipe JSON-LD: pull a title and
// image from Open Graph / Twitter / <title> so Manual entry can be pre-filled.
function metaContent(html: string, key: string): string | null {
  const a = html.match(
    new RegExp(
      `<meta[^>]*(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`,
      "i",
    ),
  );
  if (a) return clean(a[1]) || null;
  const b = html.match(
    new RegExp(
      `<meta[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`,
      "i",
    ),
  );
  return b ? clean(b[1]) || null : null;
}

// Strip a page down to visible text for LLM extraction (drops scripts/styles/tags).
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function scrapeFallback(html: string): {
  title: string | null;
  image_url: string | null;
} {
  let title = metaContent(html, "og:title") ?? metaContent(html, "twitter:title");
  if (!title) {
    const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    title = t ? clean(t[1]) || null : null;
  }
  const image_url =
    metaContent(html, "og:image") ?? metaContent(html, "twitter:image");
  return { title, image_url };
}
