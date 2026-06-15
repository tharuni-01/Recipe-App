import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/lib/ui";
import { createRecipe } from "../actions";
import { SubmitButton } from "../_components/submit-button";

// Manual entry (CONTEXT.md). Also the landing path when Import can't extract a
// Source — in that case the fields arrive pre-filled via query params.
export default async function NewRecipePage({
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
  const fromImport = str("from") === "import";
  const fetchFailed = str("fetch_failed") === "1";
  const title = str("title");
  const sourceUrl = str("source_url");
  const imageUrl = str("image_url");

  return (
    <main className={ui.page}>
      <header className="flex items-center justify-between py-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          New recipe
        </h1>
        <Link href="/" className={ui.btnGhost}>
          Cancel
        </Link>
      </header>

      {fromImport && (
        <div className="mb-4 rounded-xl border border-accent/20 bg-accent-soft p-3.5 text-sm text-accent">
          {fetchFailed
            ? "We couldn't open that page automatically — some sites block import. Add it by hand; the link is saved below."
            : "We couldn't fully read that page. Here's what we found — fill in the ingredients and steps."}
        </div>
      )}

      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="mb-4 aspect-[16/9] w-full rounded-2xl border border-border object-cover"
        />
      )}

      <form action={createRecipe} className={`${ui.card} flex flex-col gap-5 p-5`}>
        <label className={ui.label}>
          Title
          <input name="title" required autoFocus defaultValue={title} className={ui.input} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className={ui.label}>
            Servings
            <input name="servings" placeholder="e.g. 4" className={ui.input} />
          </label>
          <label className={ui.label}>
            Total time
            <input name="total_time" placeholder="e.g. 45 min" className={ui.input} />
          </label>
        </div>

        <label className={ui.label}>
          Ingredients <span className={ui.hint}>— one per line</span>
          <textarea
            name="ingredients"
            rows={6}
            placeholder={"2 cloves garlic, minced\n1 cup rice\nsalt, to taste"}
            className={ui.input}
          />
        </label>

        <label className={ui.label}>
          Steps <span className={ui.hint}>— one per line</span>
          <textarea
            name="steps"
            rows={6}
            placeholder={"Rinse the rice.\nSauté the garlic.\nSimmer 20 minutes."}
            className={ui.input}
          />
        </label>

        <label className={ui.label}>
          Tags <span className={ui.hint}>— comma separated, optional</span>
          <input name="tags" placeholder="dinner, quick, vegetarian" className={ui.input} />
        </label>

        <label className={ui.label}>
          Source URL <span className={ui.hint}>— optional</span>
          <input name="source_url" type="url" defaultValue={sourceUrl} placeholder="https://…" className={ui.input} />
        </label>

        <input type="hidden" name="image_url" value={imageUrl} />

        <div className="pt-1">
          <SubmitButton>Save recipe</SubmitButton>
        </div>
      </form>
    </main>
  );
}
