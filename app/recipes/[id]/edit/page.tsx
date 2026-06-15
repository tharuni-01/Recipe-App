import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Recipe } from "@/lib/recipe";
import { ui } from "@/lib/ui";
import { updateRecipe } from "../../actions";
import { SubmitButton } from "../../_components/submit-button";

// Edit any field of a Recipe (Issue 7). Pre-filled from the current values.
export default async function EditRecipePage({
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
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Edit recipe
        </h1>
        <Link href={`/recipes/${recipe.id}`} className={ui.btnGhost}>
          Cancel
        </Link>
      </header>

      <form action={updateRecipe} className={`${ui.card} flex flex-col gap-5 p-5`}>
        <input type="hidden" name="id" value={recipe.id} />

        <label className={ui.label}>
          Title
          <input name="title" required defaultValue={recipe.title} className={ui.input} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className={ui.label}>
            Servings
            <input name="servings" defaultValue={recipe.servings ?? ""} className={ui.input} />
          </label>
          <label className={ui.label}>
            Total time
            <input name="total_time" defaultValue={recipe.total_time ?? ""} className={ui.input} />
          </label>
        </div>

        <label className={ui.label}>
          Ingredients <span className={ui.hint}>— one per line</span>
          <textarea
            name="ingredients"
            rows={6}
            defaultValue={recipe.ingredients.map((i) => i.raw).join("\n")}
            className={ui.input}
          />
        </label>

        <label className={ui.label}>
          Steps <span className={ui.hint}>— one per line</span>
          <textarea
            name="steps"
            rows={6}
            defaultValue={recipe.steps.join("\n")}
            className={ui.input}
          />
        </label>

        <label className={ui.label}>
          Tags <span className={ui.hint}>— comma separated</span>
          <input
            name="tags"
            defaultValue={recipe.tags.join(", ")}
            placeholder="dinner, quick, vegetarian"
            className={ui.input}
          />
        </label>

        <label className={ui.label}>
          Source URL <span className={ui.hint}>— optional</span>
          <input name="source_url" type="url" defaultValue={recipe.source_url ?? ""} className={ui.input} />
        </label>

        <input type="hidden" name="image_url" value={recipe.image_url ?? ""} />

        <div className="pt-1">
          <SubmitButton>Save changes</SubmitButton>
        </div>
      </form>
    </main>
  );
}
