import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Recipe } from "@/lib/recipe";
import { ui } from "@/lib/ui";
import { DeleteRecipeButton } from "../_components/delete-recipe-button";

// Recipe read view (CONTEXT.md): a clean, phone-readable view to cook from.
// Ingredients display exactly as written (their raw line).
export default async function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: recipe } = await supabase
    .from("recipes")
    .select("*")
    .eq("id", id)
    .maybeSingle<Recipe>();

  if (!recipe) notFound();

  return (
    <main className={ui.page}>
      <header className="flex items-center justify-between py-4">
        <Link href="/" className={ui.btnGhost}>
          ← All recipes
        </Link>
        <Link
          href={`/recipes/${recipe.id}/edit`}
          className="text-sm font-medium text-accent transition hover:brightness-110"
        >
          Edit
        </Link>
      </header>

      {recipe.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={recipe.image_url}
          alt={recipe.title}
          className="aspect-[16/9] w-full rounded-2xl border border-border object-cover shadow-sm"
        />
      )}

      <h1 className="mt-5 font-display text-3xl font-semibold leading-tight tracking-tight">
        {recipe.title}
      </h1>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        {recipe.servings && <span>Serves {recipe.servings}</span>}
        {recipe.total_time && <span>{recipe.total_time}</span>}
        {recipe.source_url && (
          <a
            href={recipe.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline-offset-2 hover:underline"
          >
            Source ↗
          </a>
        )}
      </div>

      {recipe.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {recipe.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`/?tag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent transition hover:brightness-95"
              >
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 grid gap-8 sm:grid-cols-[minmax(0,1fr)_1.4fr]">
        {recipe.ingredients.length > 0 && (
          <section className={`${ui.card} h-fit p-5`}>
            <h2 className="font-display text-lg font-semibold">Ingredients</h2>
            <ul className="mt-3 flex flex-col gap-2.5">
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className="flex gap-2.5 text-[15px]">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {ing.raw}
                </li>
              ))}
            </ul>
          </section>
        )}

        {recipe.steps.length > 0 && (
          <section>
            <h2 className="font-display text-lg font-semibold">Steps</h2>
            <ol className="mt-3 flex flex-col gap-4">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 text-[15px] leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <div className="mt-12 border-t border-border pt-5">
        <DeleteRecipeButton id={recipe.id} />
      </div>
    </main>
  );
}
