-- Recipe Tracking App — schema (Issue 1: walking skeleton)
-- Run this in the Supabase dashboard → SQL Editor.
-- Vocabulary follows ../../../CONTEXT.md; respects ADR-0001 and ADR-0002.

create table if not exists public.recipes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),

  title       text not null,

  -- Source (ADR-0001): provenance only, never a live link, never an identity key.
  source_url  text,
  image_url   text,

  servings    text,
  total_time  text,

  -- Ingredients are hybrid (ADR-0002): each element always carries the raw text
  -- line, plus an optional structured slot:
  --   { "raw": "2 cloves garlic, minced",
  --     "quantity": 2, "unit": "clove", "item": "garlic", "note": "minced" }
  -- Only "raw" is required; the rest are populated opportunistically.
  ingredients jsonb not null default '[]'::jsonb,

  -- Steps: ordered array of strings.
  steps       jsonb not null default '[]'::jsonb,

  -- Tags: free-text labels (CONTEXT.md). Optional, never required.
  tags        text[] not null default '{}',

  created_at  timestamptz not null default now()
);

create index if not exists recipes_user_id_created_at_idx
  on public.recipes (user_id, created_at desc);

-- Single-user-now, but each row is owned by its creator so adding sharing later
-- is additive, not a rewrite. Row Level Security enforces ownership.
alter table public.recipes enable row level security;

drop policy if exists "own recipes - select" on public.recipes;
create policy "own recipes - select" on public.recipes
  for select using (auth.uid() = user_id);

drop policy if exists "own recipes - insert" on public.recipes;
create policy "own recipes - insert" on public.recipes
  for insert with check (auth.uid() = user_id);

drop policy if exists "own recipes - update" on public.recipes;
create policy "own recipes - update" on public.recipes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own recipes - delete" on public.recipes;
create policy "own recipes - delete" on public.recipes
  for delete using (auth.uid() = user_id);

-- Full-text search (Issue 5). Also available standalone in 0002-search.sql.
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

alter table public.recipes
  add column if not exists search tsvector
  generated always as (
    to_tsvector('english', public.recipe_search_text(title, ingredients, steps))
  ) stored;

create index if not exists recipes_search_idx
  on public.recipes using gin (search);
