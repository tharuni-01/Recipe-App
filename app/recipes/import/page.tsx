import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/lib/ui";
import { importRecipe, importRecipeFromText } from "../actions";
import { SubmitButton } from "../_components/submit-button";

// Import (CONTEXT.md): the primary way to add a Recipe — paste a Source URL.
export default async function ImportRecipePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const dup = str("dup");
  const url = str("url");

  return (
    <main className={ui.page}>
      <header className="flex items-center justify-between py-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Add a recipe
        </h1>
        <Link href="/" className={ui.btnGhost}>
          Cancel
        </Link>
      </header>

      {dup && (
        // Re-import notice (ADR-0001): never silently duplicate or block.
        <div className="mb-4 rounded-xl border border-accent/20 bg-accent-soft p-3.5 text-sm text-accent">
          <p className="font-medium">You already saved a recipe from this link.</p>
          <div className="mt-2 flex items-center gap-4">
            <Link href={`/recipes/${dup}`} className="font-medium underline">
              Open it
            </Link>
            <form action={importRecipe}>
              <input type="hidden" name="url" value={url} />
              <input type="hidden" name="force" value="1" />
              <button className="underline">Import anyway</button>
            </form>
          </div>
        </div>
      )}

      <form action={importRecipe} className={`${ui.card} flex flex-col gap-3 p-5`}>
        <label className={ui.label}>
          Recipe URL
          <input
            name="url"
            type="url"
            required
            autoFocus
            defaultValue={url}
            placeholder="https://… paste a recipe link"
            className={ui.input}
          />
        </label>
        <div className="pt-1">
          <SubmitButton>Import</SubmitButton>
        </div>
      </form>

      <details className={`${ui.card} mt-4 p-4`}>
        <summary className="cursor-pointer text-sm font-medium text-foreground/80">
          Site blocked, or pasting from elsewhere? Use AI ✨
        </summary>
        <p className="mt-2 text-sm text-muted">
          Some sites (AllRecipes, Serious Eats…) block automatic import. Copy the
          recipe text from the page and paste it here — AI will structure it.
        </p>
        <form action={importRecipeFromText} className="mt-3 flex flex-col gap-3">
          <textarea
            name="text"
            required
            rows={8}
            placeholder="Paste the full recipe text — title, ingredients, and steps…"
            className={ui.input}
          />
          <input
            name="source_url"
            type="url"
            placeholder="Original URL (optional)"
            className={ui.input}
          />
          <div>
            <SubmitButton>Extract with AI</SubmitButton>
          </div>
        </form>
      </details>

      <p className="mt-6 text-center text-sm text-muted">
        No link?{" "}
        <Link href="/recipes/new" className="text-accent underline">
          Add it by hand
        </Link>
        .
      </p>
    </main>
  );
}
