// The Recipe model and parsing helpers. Vocabulary follows ../CONTEXT.md.

// An Ingredient (CONTEXT.md): always the raw text line as written, plus an
// optional structured slot (ADR-0002). Only `raw` is required; the structured
// fields stay null until a later slice (scaling / shopping list) populates them.
export type Ingredient = {
  raw: string;
  quantity?: number | null;
  unit?: string | null;
  item?: string | null;
  note?: string | null;
};

// A Recipe (CONTEXT.md): the user's editable record. Mirrors public.recipes.
export type Recipe = {
  id: string;
  user_id: string;
  title: string;
  source_url: string | null; // Source = provenance only (ADR-0001)
  image_url: string | null;
  servings: string | null;
  total_time: string | null;
  ingredients: Ingredient[];
  steps: string[];
  tags: string[];
  created_at: string;
};

// Split a textarea into trimmed, non-empty lines.
export function parseLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

// One Ingredient per non-empty line; raw text preserved exactly (ADR-0002).
export function parseIngredients(text: string): Ingredient[] {
  return parseLines(text).map((raw) => ({ raw }));
}

// Comma-separated free-text tags, trimmed, de-duplicated case-insensitively.
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of text.split(",").map((t) => t.trim()).filter(Boolean)) {
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(tag);
    }
  }
  return out;
}

export function emptyToNull(value: FormDataEntryValue | null): string | null {
  const s = typeof value === "string" ? value.trim() : "";
  return s.length > 0 ? s : null;
}
