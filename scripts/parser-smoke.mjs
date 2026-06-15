// Ad-hoc smoke test for the pure JSON-LD parser. Run: node scripts/parser-smoke.mjs
// (Not a real test suite — a fixture-backed Vitest suite comes when the harness lands.)
import { parseRecipeFromHtml } from "../lib/import/parse-recipe.ts";

const fixtures = {
  "top-level Recipe": `<html><head>
    <script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: "Garlic Rice",
      image: "https://x/img.jpg",
      recipeYield: "4 servings",
      prepTime: "PT10M",
      cookTime: "PT20M",
      recipeIngredient: ["2 cloves garlic, minced", "1 cup rice", "salt, to taste"],
      recipeInstructions: [
        { "@type": "HowToStep", text: "Rinse the rice." },
        { "@type": "HowToStep", text: "Saute the garlic." },
      ],
    })}</script></head><body></body></html>`,

  "@graph + array @type + HowToSection": `<html><script type="application/ld+json">${JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebSite", name: "Blog" },
        {
          "@type": ["Thing", "Recipe"],
          name: "Two-Part Stew",
          image: [{ "@type": "ImageObject", url: "https://x/stew.jpg" }],
          recipeYield: [6],
          totalTime: "PT1H30M",
          recipeIngredient: ["500g beef", "2 carrots"],
          recipeInstructions: [
            {
              "@type": "HowToSection",
              itemListElement: [
                { "@type": "HowToStep", text: "Brown the beef." },
                { "@type": "HowToStep", text: "Add carrots." },
              ],
            },
          ],
        },
      ],
    },
  )}</script></html>`,

  "no recipe (should be null)": `<html><script type="application/ld+json">${JSON.stringify(
    { "@type": "Article", name: "Not a recipe" },
  )}</script></html>`,
};

let ok = true;
for (const [label, html] of Object.entries(fixtures)) {
  const r = parseRecipeFromHtml(html);
  console.log(`\n--- ${label} ---`);
  console.log(JSON.stringify(r, null, 2));
  if (label.includes("null") && r !== null) ok = false;
  if (!label.includes("null") && (!r || !r.title || r.ingredients.length === 0))
    ok = false;
}
console.log(`\n${ok ? "PASS ✅" : "FAIL ❌"}`);
process.exit(ok ? 0 : 1);
