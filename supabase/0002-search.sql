-- Issue 5: full-text search over a Recipe's title, ingredient raw lines, and steps.
-- Run this in the Supabase dashboard → SQL Editor (additive; safe to re-run).

-- Immutable helper: flatten the searchable text out of a recipe's columns.
-- (ingredients is a jsonb array of {raw,...}; steps is a jsonb array of strings.)
create or replace function public.recipe_search_text(
  title text, ingredients jsonb, steps jsonb
) returns text language sql immutable as $$
  select
    coalesce(title, '') || ' ' ||
    coalesce(
      (select string_agg(elem->>'raw', ' ')
       from jsonb_array_elements(ingredients) as elem),
      ''
    ) || ' ' ||
    coalesce(
      (select string_agg(s, ' ')
       from jsonb_array_elements_text(steps) as s),
      ''
    );
$$;

-- Stored generated tsvector — backfills existing rows automatically.
alter table public.recipes
  add column if not exists search tsvector
  generated always as (
    to_tsvector('english', public.recipe_search_text(title, ingredients, steps))
  ) stored;

-- GIN index makes the full-text match fast.
create index if not exists recipes_search_idx
  on public.recipes using gin (search);
