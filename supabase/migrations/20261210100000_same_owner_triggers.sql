-- =============================================================================
-- Same-account rule as triggers, not foreign keys.
--
-- 20261210090000 added (id, owner_id) foreign keys so records can't point at
-- another account's category or schedule. Those extra foreign keys gave the
-- Supabase API two relationships between the same tables, so embedded reads
-- like transactions -> categories became ambiguous and failed. The rule is
-- the same; it is now enforced by a trigger, which the API doesn't see.
-- =============================================================================

alter table public.transactions
  drop constraint transactions_category_same_owner,
  drop constraint transactions_schedule_same_owner;
alter table public.recurring_schedules drop constraint recurring_schedules_category_same_owner;
alter table public.budgets drop constraint budgets_category_same_owner;
alter table public.categories drop constraint categories_id_owner_key;
alter table public.recurring_schedules drop constraint recurring_schedules_id_owner_key;

-- Security definer so the check sees the referenced row whoever is writing
-- (the app, the daily job or a restore), and gives one clear error.
create function private.enforce_same_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.categories c where c.id = new.category_id and c.owner_id = new.owner_id) then
    raise exception 'Category belongs to another account'
      using errcode = '23503', hint = 'same_owner';
  end if;

  if tg_table_name = 'transactions' then
    if new.recurring_schedule_id is not null
       and not exists (select 1 from public.recurring_schedules s where s.id = new.recurring_schedule_id and s.owner_id = new.owner_id) then
      raise exception 'Recurring schedule belongs to another account'
        using errcode = '23503', hint = 'same_owner';
    end if;
  end if;

  return new;
end;
$$;

create trigger transactions_same_owner
  before insert or update of category_id, recurring_schedule_id, owner_id on public.transactions
  for each row execute function private.enforce_same_owner();

create trigger recurring_schedules_same_owner
  before insert or update of category_id, owner_id on public.recurring_schedules
  for each row execute function private.enforce_same_owner();

create trigger budgets_same_owner
  before insert or update of category_id, owner_id on public.budgets
  for each row execute function private.enforce_same_owner();
