-- =============================================================================
-- First-visit welcome (decisions.md "Welcome introduction").
-- profiles.intro_seen_at is set when someone closes the welcome; until then
-- Home shows it once. Accounts that existed before this change have already
-- found their way around, so they're marked as seen.
-- =============================================================================
alter table public.profiles add column intro_seen_at timestamptz;
update public.profiles set intro_seen_at = now();
