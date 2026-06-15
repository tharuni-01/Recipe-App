"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  emptyToNull,
  parseIngredients,
  parseLines,
  parseTags,
} from "@/lib/recipe";
import { fetchPage } from "@/lib/import/fetch-page";
import {
  htmlToText,
  parseRecipeFromHtml,
  scrapeFallback,
} from "@/lib/import/parse-recipe";
import { extractRecipeWithClaude } from "@/lib/import/extract-with-llm";
import type { ParsedRecipe } from "@/lib/import/parse-recipe";

// Create a Recipe by hand (Manual entry, CONTEXT.md). Returns by redirecting to
// the new Recipe's read view.
export async function createRecipe(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const title = emptyToNull(formData.get("title"));
  if (!title) throw new Error("Title is required");

  const { data, error } = await supabase
    .from("recipes")
    .insert({
      user_id: user.id,
      title,
      source_url: emptyToNull(formData.get("source_url")),
      image_url: emptyToNull(formData.get("image_url")),
      servings: emptyToNull(formData.get("servings")),
      total_time: emptyToNull(formData.get("total_time")),
      ingredients: parseIngredients(String(formData.get("ingredients") ?? "")),
      steps: parseLines(String(formData.get("steps") ?? "")),
      tags: parseTags(String(formData.get("tags") ?? "")),
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  redirect(`/recipes/${data.id}`);
}

// Edit an existing Recipe. RLS ensures only the owner can update it. Editing
// never re-fetches or alters the Source automatically (ADR-0001).
export async function updateRecipe(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  console.error("[updateRecipe] user?", !!user, "id:", formData.get("id"));
  if (!user) redirect("/login");

  const id = emptyToNull(formData.get("id"));
  if (!id) throw new Error("Missing recipe id");
  const title = emptyToNull(formData.get("title"));
  if (!title) throw new Error("Title is required");

  const { error } = await supabase
    .from("recipes")
    .update({
      title,
      source_url: emptyToNull(formData.get("source_url")),
      image_url: emptyToNull(formData.get("image_url")),
      servings: emptyToNull(formData.get("servings")),
      total_time: emptyToNull(formData.get("total_time")),
      ingredients: parseIngredients(String(formData.get("ingredients") ?? "")),
      steps: parseLines(String(formData.get("steps") ?? "")),
      tags: parseTags(String(formData.get("tags") ?? "")),
    })
    .eq("id", id);

  if (error) {
    console.error("[updateRecipe] db error:", error.message);
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath(`/recipes/${id}`);
  redirect(`/recipes/${id}`);
}

// Delete a Recipe. RLS ensures only the owner can delete it.
export async function deleteRecipe(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const id = emptyToNull(formData.get("id"));
  if (!id) throw new Error("Missing recipe id");

  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/");
  redirect("/");
}

// Import a Recipe from a Source URL (the hero path). Fetch + parse run entirely
// server-side. The Source URL is stored as provenance only (ADR-0001).
export async function importRecipe(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const url = emptyToNull(formData.get("url"));
  if (!url) throw new Error("Paste a recipe URL to import.");
  const force = formData.get("force") === "1";

  // Re-import notice (ADR-0001): a Source is provenance, not an identity key.
  // If this URL is already saved, surface the choice instead of duplicating.
  if (!force) {
    const { data: existing } = await supabase
      .from("recipes")
      .select("id")
      .eq("source_url", url)
      .limit(1)
      .maybeSingle();
    if (existing) {
      redirect(
        `/recipes/import?dup=${existing.id}&url=${encodeURIComponent(url)}`,
      );
    }
  }

  // Couldn't even fetch the page (paywall / bot-block / network)? Don't error —
  // fall through to Manual entry with the link saved.
  let html: string | null = null;
  try {
    html = await fetchPage(url);
  } catch {
    html = null;
  }
  if (html === null) {
    const params = new URLSearchParams({
      from: "import",
      source_url: url,
      fetch_failed: "1",
    });
    redirect(`/recipes/new?${params.toString()}`);
  }

  let recipe: ParsedRecipe | null = parseRecipeFromHtml(html);

  // No JSON-LD? Try LLM extraction over the page text (v2 fallback). Borrow the
  // Open Graph image since the model only extracts text fields.
  if (!recipe) {
    const llm = await extractRecipeWithClaude(htmlToText(html));
    if (llm) recipe = { ...llm, image_url: scrapeFallback(html).image_url };
  }

  if (!recipe) {
    // Still nothing: pre-fill Manual entry with best-effort title/image.
    const fb = scrapeFallback(html);
    const params = new URLSearchParams({ from: "import", source_url: url });
    if (fb.title) params.set("title", fb.title);
    if (fb.image_url) params.set("image_url", fb.image_url);
    redirect(`/recipes/new?${params.toString()}`);
  }

  const { data, error } = await supabase
    .from("recipes")
    .insert({
      user_id: user.id,
      title: recipe.title,
      source_url: url,
      image_url: recipe.image_url,
      servings: recipe.servings,
      total_time: recipe.total_time,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      tags: [],
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  redirect(`/recipes/${data.id}`);
}

// Paste-text import (v2): the user pastes recipe text (e.g. from a site our
// server can't fetch — AllRecipes, Serious Eats), and Claude structures it.
export async function importRecipeFromText(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const text = emptyToNull(formData.get("text"));
  const sourceUrl = emptyToNull(formData.get("source_url"));
  if (!text) throw new Error("Paste the recipe text first.");

  const recipe = await extractRecipeWithClaude(text);
  if (!recipe) {
    // No API key, or not a recipe → graceful Manual entry fallback.
    const params = new URLSearchParams({ from: "import" });
    if (sourceUrl) params.set("source_url", sourceUrl);
    redirect(`/recipes/new?${params.toString()}`);
  }

  const { data, error } = await supabase
    .from("recipes")
    .insert({
      user_id: user.id,
      title: recipe.title,
      source_url: sourceUrl,
      image_url: recipe.image_url,
      servings: recipe.servings,
      total_time: recipe.total_time,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      tags: [],
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  redirect(`/recipes/${data.id}`);
}
