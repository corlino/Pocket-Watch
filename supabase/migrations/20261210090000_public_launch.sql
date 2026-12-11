-- =============================================================================
-- Phase 3 — public launch (docs/decisions.md "Public launch").
--
-- * Anyone can create an account, up to a cap (100 to start). The cap lives
--   in private.app_settings so it can be raised from the Supabase dashboard
--   without a code change. Deleting an account frees a place.
-- * Every reference between rows must stay inside one account: a user can
--   never point a transaction, schedule or budget at someone else's category
--   or schedule, even if they learn its id.
-- * The recurring job's troubleshooting log is no longer readable by users.
-- * Australian dollar display currency.
-- * preferences.last_backup_at drives the monthly "back up your data" reminder.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Sign-up cap
-- -----------------------------------------------------------------------------
create table private.app_settings (
  id smallint primary key default 1 check (id = 1),
  max_accounts integer not null default 100 check (max_accounts >= 0)
);
insert into private.app_settings (id) values (1);

-- Refuses a new account once the cap is reached. An advisory lock serialises
-- concurrent sign-ups so two people can't both take the last place.
create function private.enforce_account_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap integer;
begin
  perform pg_advisory_xact_lock(hashtext('pocket-watch-account-cap'));
  select max_accounts into cap from private.app_settings where id = 1;
  if cap is not null and (select count(*) from auth.users) >= cap then
    raise exception 'Pocket Watch is full: no new accounts can be created right now'
      using errcode = 'P0001', hint = 'signups_full';
  end if;
  return new;
end;
$$;

create trigger enforce_account_cap
  before insert on auth.users
  for each row execute function private.enforce_account_cap();

-- Lets the sign-up screen say "full" before anyone types anything.
create function public.signups_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select count(*) from auth.users) < (select max_accounts from private.app_settings where id = 1),
    true
  );
$$;

revoke all on function public.signups_open() from public;
grant execute on function public.signups_open() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Keep every reference inside one account
-- -----------------------------------------------------------------------------
alter table public.categories add constraint categories_id_owner_key unique (id, owner_id);
alter table public.recurring_schedules add constraint recurring_schedules_id_owner_key unique (id, owner_id);

alter table public.transactions
  add constraint transactions_category_same_owner
    foreign key (category_id, owner_id) references public.categories (id, owner_id),
  add constraint transactions_schedule_same_owner
    foreign key (recurring_schedule_id, owner_id) references public.recurring_schedules (id, owner_id)
    on delete set null (recurring_schedule_id);

alter table public.recurring_schedules
  add constraint recurring_schedules_category_same_owner
    foreign key (category_id, owner_id) references public.categories (id, owner_id);

alter table public.budgets
  add constraint budgets_category_same_owner
    foreign key (category_id, owner_id) references public.categories (id, owner_id) on delete cascade;

-- -----------------------------------------------------------------------------
-- The processing log is for the service role only
-- -----------------------------------------------------------------------------
drop policy "Authenticated can read processing runs" on public.recurring_processing_runs;
revoke all on public.recurring_processing_runs from authenticated;

-- -----------------------------------------------------------------------------
-- Australian dollar
-- -----------------------------------------------------------------------------
alter table public.preferences drop constraint preferences_currency_display_check;
alter table public.preferences add constraint preferences_currency_display_check
  check (currency_display in ('CAD', 'USD', 'AUD', 'EUR', 'GBP'));

-- -----------------------------------------------------------------------------
-- Monthly backup reminder
-- -----------------------------------------------------------------------------
alter table public.preferences add column last_backup_at timestamptz;

-- -----------------------------------------------------------------------------
-- New accounts set their own name at sign-up; this is only a fallback.
-- -----------------------------------------------------------------------------
alter table public.profiles alter column display_name set default 'Friend';
