"use client";

import { deleteRecipe } from "../actions";

// Delete with a confirm guard (destructive). Submits the server action.
export function DeleteRecipeButton({ id }: { id: string }) {
  return (
    <form
      action={deleteRecipe}
      onSubmit={(e) => {
        if (!confirm("Delete this recipe? This can’t be undone.")) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50">
        Delete recipe
      </button>
    </form>
  );
}
