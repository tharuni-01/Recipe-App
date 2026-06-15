// End-to-end smoke: fetch a real URL + run the parser. Run:
//   node scripts/import-smoke.mjs <url>
import { parseRecipeFromHtml } from "../lib/import/parse-recipe.ts";

const urls = process.argv.slice(2);
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

for (const url of urls) {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
    });
    const html = await res.text();
    const parsed = parseRecipeFromHtml(html);
    console.log(`\n=== ${url}  (HTTP ${res.status}) ===`);
    if (!parsed) {
      console.log("  no recipe JSON-LD found");
    } else {
      console.log(`  title: ${parsed.title}`);
      console.log(`  servings: ${parsed.servings}   time: ${parsed.total_time}`);
      console.log(`  ingredients: ${parsed.ingredients.length}   steps: ${parsed.steps.length}`);
      console.log(`  first ingredient: ${parsed.ingredients[0]?.raw}`);
    }
  } catch (e) {
    console.log(`\n=== ${url} ===\n  ERROR: ${e.message}`);
  }
}
