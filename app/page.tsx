import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/lib/ui";

// The collection. Full-text search via ?q= (Issue 5) and tag filtering via
// ?tag= (Issue 6) combine; no filter shows everything.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string }>;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const tag = (typeof sp.tag === "string" ? sp.tag : "").trim();

  let query = supabase
    .from("recipes")
    .select("id, title, tags, image_url, total_time, servings")
    .order("created_at", { ascending: false });
  if (tag) query = query.contains("tags", [tag]);
  if (q) {
    query = query.textSearch("search", q, { type: "websearch", config: "english" });
  }
  const { data: recipes } = await query;
  const results = recipes ?? [];

  const filtering = q.length > 0 || tag.length > 0;
  const collectionEmpty = !filtering && results.length === 0;

  return (
    <main className={ui.page}>
      <header className="flex items-end justify-between border-b border-border py-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Your recipes
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            A cookbook that follows you everywhere.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/recipes/import" className={ui.btnSmall}>
            + Add
          </Link>
          <form action="/auth/signout" method="post">
            <button className={ui.btnGhost}>Sign out</button>
          </form>
        </div>
      </header>

      {collectionEmpty ? (
        <div className="mt-24 flex flex-col items-center gap-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent-soft text-4xl">
            🍳
          </div>
          <div>
            <p className="font-display text-xl font-semibold">No recipes yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted">
              Paste a link or add one by hand — it&apos;ll show up here, on your
              phone and your laptop.
            </p>
          </div>
          <Link href="/recipes/import" className={ui.btnPrimary}>
            Add your first recipe
          </Link>
        </div>
      ) : (
        <>
          <form className="mt-6 flex gap-2">
            {tag && <input type="hidden" name="tag" value={tag} />}
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search title, ingredients, steps…"
              className={ui.input}
            />
            <button className="rounded-xl border border-border bg-card px-4 text-sm font-medium transition hover:border-accent hover:text-accent">
              Search
            </button>
          </form>

          {tag && (
            <div className="mt-4 flex items-center gap-2 text-sm">
              <span className="text-muted">Tagged</span>
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-white">
                {tag}
              </span>
              <Link
                href={q ? `/?q=${encodeURIComponent(q)}` : "/"}
                className="text-muted underline hover:text-foreground"
              >
                Clear
              </Link>
            </div>
          )}

          {results.length > 0 ? (
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {results.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/recipes/${r.id}`}
                    className="group block overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {r.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.image_url}
                        alt=""
                        className="aspect-[16/10] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[16/10] w-full items-center justify-center bg-accent-soft text-5xl">
                        🍽️
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="font-display text-lg font-semibold leading-snug transition group-hover:text-accent">
                        {r.title}
                      </h3>
                      {(r.total_time || r.servings) && (
                        <p className="mt-1 text-sm text-muted">
                          {[r.total_time, r.servings && `Serves ${r.servings}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      {r.tags && r.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {r.tags.slice(0, 4).map((t: string) => (
                            <span key={t} className={ui.chip}>
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-20 flex flex-col items-center gap-2 text-center">
              <p className="font-display text-lg font-semibold">
                No recipes {tag ? `tagged “${tag}”` : ""}
                {tag && q ? " and " : ""}
                {q ? `matching “${q}”` : ""}.
              </p>
              <Link href="/" className="text-sm text-muted underline">
                Clear filters
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
