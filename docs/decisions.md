# Pocket Watch — Decisions & Deviations Log

Decisions made with the product owner on 2026-11-19 that refine or override the
PRD, TAD, Style Guide and Component Specs. Where this file conflicts with those
documents, this file wins.

## Visual source of truth

- `docs/references.png` is the primary visual reference.
- **Mobile is the primary design target** (overrides "desktop primary" in the
  Style Guide and PRD §11.2). Desktop still gets the sidebar layout.
- Minimum text size is 11px; essential content is 12px or larger.

## Product decisions

| Topic | Decision |
| --- | --- |
| Subscriptions location | A **Subscriptions tab on the Budget page** (Categories / Transactions / Subscriptions), as in the reference. |
| Subscriptions model | A subscription is a `recurring_schedules` row with `is_subscription = true` (expense only), plus an optional `icon`. The Add Subscription form's renewal date is the next charge; nothing is recorded until that date. |
| Billing cycles | Weekly and Monthly only (PRD FR-TRANS-012). |
| Transaction form | Date only — no time field. |
| Description length | 100 characters. |
| Home hero figure | Net Cash Flow for the selected month replaces "My Current Balance". |
| Notification bell | Lists transactions created automatically by recurring schedules since the bell was last opened (`transactions.source = 'recurring'`, `profiles.notifications_seen_at`). |
| Profile menu | Edit Profile, Security, Appearance, Regional, Categories, Data, Sign Out. No Privacy, Help & Support or Terms items; no email shown. |
| Savings | Not a default category. Savings is emphasised in Analytics (savings rate / savings chart). |
| Default categories | PRD §6.1 list. |
| Budget amounts | Zero is allowed. |
| Analytics content | PRD list (FR-AN-001…008) plus the reference's savings chart as an extra. |
| Session length | 7 days of inactivity before sign-out. |
| Password policy | Minimum 6 characters with upper-case, lower-case and a number (owner's choice; Supabase minimum). |
| Currencies | CAD (default), USD, EUR, GBP — display only, never converted. |
| Date format | MM/DD/YYYY default (DD/MM/YYYY and YYYY-MM-DD available in Profile). |
| Timezone | `America/Vancouver`. |

## Phase 4 notes

- **Appearance** (dark / light / system) is saved in `preferences` and mirrored
  to the `pw-theme` cookie at sign-in and on change, so the inline script
  applies it before first paint on every device. "System" follows the phone
  live.
- **Regional**: currency, date and number format change display only; stored
  amounts are never converted. Native date pickers keep the phone's format.
- **CSV export** (`/api/export`): plain decimal amounts plus a signed column,
  RFC 4180 quoting, UTF-8 BOM for Excel, and formula-injection protection.
- **Restore** (`/api/restore` → `public.restore_backup`): validated twice
  (browser preview, then server), requires typing RESTORE, and replaces all data
  in one database transaction — any failure leaves everything unchanged. IDs,
  relationships and archived states are preserved; owner always comes from the
  session. Backups are limited to 4 MB (Vercel request limit).
- **Accessibility**: axe (WCAG 2.2 AA rules) passes on every page in both
  themes after fixes (dark muted text lightened to #A9C8C9; neutral savings
  badge; light-mode Total Spent uses primary text; charts hidden from assistive
  tech are also `inert`; skip-to-content link).

## Mobile rules (from the mobile audit)

- **Form controls are 16px on phones** (14px from tablet up). iOS Safari zooms
  the whole page when a field under 16px is focused, which then leaves the page
  zoomed and invites pinch-out.
- **Viewport:** `minimum-scale=1` (pinch-zoom in still works) and
  `overflow-x: clip` on html/body as a safety net.
- **Grids always declare a base column** (`grid-cols-1` etc.). A bare `grid`
  sizes its track to the widest content, so a long name or amount widened the
  page.
- **Money is never truncated.** Large figures step their font size down via
  `components/financial/fit-text.ts`; multi-amount lines may wrap between
  amounts.
- **Native date/month fields** have native appearance turned off globally:
  iOS Safari otherwise gives them an intrinsic minimum width and ignores
  `width: 100%`, pushing them off the right edge.
- **Dropdowns** match their field's width, never exceed the screen
  (`max-w: 100vw - 16px`, 8px collision padding) and wrap long option labels.

## Phase 3 notes (Analytics)

- **Filters** (period presets, month, year, custom range, category, type) live
  in the URL and drive every section. Net cash flow and savings rate show "—"
  when a type or category filter is on, because they compare income with
  expenses.
- **Expense breakdown** keeps the donut the PRD/Style Guide ask for, paired with
  a ranked list (icon, name, amount, %, bar) so categories are identified and
  compared without relying on colour. More than 6 categories fold into "Other".
  Known limitation: brand blue and purple are hard to tell apart for some
  colour-blind readers; the list carries identity.
- **Trends** draw Net cash flow as a dashed line in the primary text colour
  (mint was too close to income cyan).
- **Savings** ignores type/category filters (it needs both) and says so.
- **Subscriptions** in Analytics show subscription vs other expenses per month
  plus the active list with monthly equivalents; management stays on the Budget
  page.
- **Historical comparison** compares any two months or years (category filter
  applies). **Budget history** keeps monthly and yearly separate.
- Chart colours reference `--pw-*` tokens directly: Tailwind only emits
  `--color-*` variables that a class uses, so some were undefined at runtime.

## Phase 2 notes

- **Budget totals:** "Total Spent" and utilisation cover budgeted categories
  only, so utilisation compares like with like. Spending in unbudgeted
  categories is shown separately ("Plus $X spent in categories without a
  budget" and a "Without a budget" list) and still counts in all expense
  totals and analytics (FR-BUD-010).
- **Selected month** travels in the URL (`?month=YYYY-MM`) between Home,
  Budget and Transactions; yearly budgets use `?period=yearly&year=YYYY`.
- **Subscriptions** can be added from Budget → Subscriptions, or by switching
  "Subscription" on for any recurring expense (Profile → Recurring).

## Phase 1 scope

Also added: a **Profile → Recurring** screen listing every schedule with edit/stop, so a schedule stays reachable even after all its transactions are deleted.


PRD Phase 1, plus: design tokens, app layout (sidebar + bottom navigation),
core components, and a transaction history screen.

## Technical deviations from the TAD

- **Supabase key names.** Supabase now issues publishable/secret keys, so the
  env vars are `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`
  (TAD §12 used `..._ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`).
- **Next.js 16** with Cache Components enabled (scaffold default).
- **Recurring generation runs in Postgres** (`public.process_recurring_schedules`,
  `private.generate_occurrences`) so inserting occurrences and advancing the
  schedule is atomic, with row locks. The cron route only calls it.
- **`transactions.scheduled_for`** records which occurrence a generated row
  fulfils; the unique key is `(recurring_schedule_id, scheduled_for)` rather
  than the transaction date, so editing a generated transaction's date can
  never cause a duplicate.
- **`transactions.source`** (`manual` | `recurring`) distinguishes rows the
  user entered from rows the scheduler created (drives the bell).
- **Composite foreign keys** `(category_id, type) → categories(id, category_type)`
  enforce that income/expense categories match their transactions and that only
  expense categories can be budgeted.
- **`categories.color`** stores a chart-palette key so category colours stay
  stable across Home, Analytics and Budget.
- **`recurring_processing_runs`** table logs each daily run for troubleshooting.
- **Session inactivity** is enforced by the app (Supabase's inactivity timeout
  is a paid-plan feature).
- **Tests:** schema and recurring logic are tested by running the real
  migrations in PGlite (embedded Postgres) — no Docker required.

## Design token adjustments (for WCAG 2.2 AA)

Small text must reach 4.5:1 contrast. These Style Guide values were adjusted:

| Token | Style Guide | Implemented |
| --- | --- | --- |
| Dark `text-muted` | #91B2B3 | #A9C8C9 |
| Dark `financial-expense` / negative / exceeded | #FF8B7B | #FF9686 |
| Light `brand-primary` | #078E9C | #067A86 |
| Light `text-muted` | #718D8D | #557171 |
| Light `financial-income` | #168D72 | #12785F |
| Light `financial-expense` | #C75E50 | #B14E3E |
| Light `financial-warning` | #A87917 | #8A6210 |

Chart colours were run through the dataviz palette validator. Income (cyan) vs
expenses (yellow) passes CVD separation (ΔE ≈ 17), normal-vision separation and
3:1 contrast in both modes. Light-mode yellow was darkened to #A87D12 (was 2.6:1
on white). In dark mode the brand chart colours sit above the validator's
lightness band (calibrated for near-black surfaces); they are kept because the
Pocket Watch dark surface is mid-teal and in-band colours look muddy. Charts
always ship with a legend, tooltips and a table view.

Light-mode values the Style Guide did not specify (hover, active, overlay,
chart colours, etc.) were derived to keep the same identity.

## Brand assets

- 1024px masters live in `docs/` (Logo App Icon / Dark / Light).
- iPhone and PWA icons use a **full-bleed** version of the app icon (corners
  filled with its gradient #01BDC6 → #0B9095 → #186367) because iOS renders
  transparent corners black and applies its own rounding. The browser-tab
  favicon keeps the rounded artwork.

## Styling update (2026-11-20)

- **Font:** Space Grotesk everywhere (replaces Inter), loaded with `next/font`. Figures were re-checked at 320px: no page overflow or clipped amounts.
- **Themes:** added Dark Red (`#511D1D`), Dark Purple (`#24213A`) and Yellow (`#C8BD49`). Each reference colour is the page background, with a matching accent (rose, lavender, deep olive). Yellow is a light-style theme with dark text, and the `light:` variant covers it. "System" still switches between Dark and Light.
  - All text, figure and accent pairs meet WCAG AA (4.5:1). Chart marks meet 3:1.
  - Income, expense and warning colours are re-stepped per theme so they stay distinct from the background and the accent.
  - The blue and purple chart series stay close for colour-blind readers, as in the original palette. Legends and labels carry identity.
- **Profile photo:** tap the avatar on Profile to choose a photo. The browser centre-crops it to a 512px JPEG, which also removes EXIF and location data, and you see a preview before saving.
  - Photos are stored in the private Storage bucket `avatars/<user id>/`. RLS limits access to the owner's folder.
  - `profiles.avatar_path` points at the current file. `/api/avatar` serves it to the signed-in user with private, per-version caching.
  - Old files are deleted when a photo is replaced or removed. Photos are not part of JSON backups or CSV exports.

## Public demo (2026-11-30)

A second Vercel project deploys the same code with `DEMO_MODE=true`, pointed at the **Dev** Supabase project. Production never sets `DEMO_MODE`.

- **Sign-in:** the login page shows "Enter demo". The server mints a one-time magic-link token with the secret key (no email sent) and redeems it, so no demo password exists anywhere.
- **Blocked in demo:** change password (Security screen hidden and redirected), profile photo upload, restore from backup. Everything else is editable.
- **Sample data:** `features/demo/sample-data.ts` builds a valid backup covering the 12 months up to today (fixed seed, so the same story every night). `/api/cron/reset-demo` (00:00 UTC-8, `0 8 * * *`) loads it through `restore_backup` as the demo user. The route returns 404 when `DEMO_MODE` is off.
- **Demo project environment variables:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `ADMIN_AUTH_EMAIL` (all from `.env.local` / Dev), a new `CRON_SECRET`, `APP_TIME_ZONE`, and `DEMO_MODE=true`.
- **Local preview:** the `pocket-watch-demo` launch config runs `next dev` on port 3001 with `DEMO_MODE=true`.

## Public launch (2026-12-10)

Phase 3 opens Pocket Watch to other people. Everyone, the owner included, has an ordinary account; there is no admin screen. The owner manages users in the Supabase dashboard.

- **Accounts.** Sign up with name, email, password and the password retyped. No email verification ("Confirm email" stays off), so a new account is signed in straight away. No forgot-password flow yet (it needs an email provider and a domain); the sign-up screen tells people to use a password manager. New passwords need 10+ characters with upper-case, lower-case and a number (`lib/auth/password.ts`); existing passwords keep working.
- **Account cap.** `private.app_settings.max_accounts` (100 at launch). A `before insert` trigger on `auth.users` refuses new accounts at the cap, under an advisory lock so two sign-ups can't take the last place. `public.signups_open()` lets the sign-up screen say "full" up front. Deleting an account frees a place. Raise the cap by editing that row in the Supabase table editor (schema `private`).
- **Isolation.** Row Level Security already limited every table to its owner. A trigger (`private.enforce_same_owner`) makes sure a transaction, schedule or budget can never reference another account's category or schedule, even with a known id. It's a trigger, not extra foreign keys: a second foreign key between two tables makes the Supabase API's embedded reads ambiguous and breaks every page (a test now guards against that). The recurring job's log is service-role only.
- **Bot check.** Cloudflare Turnstile (free) on sign in, sign up, change password and delete account. The site key is `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; the secret lives in Supabase (Attack Protection > CAPTCHA), which verifies the token on every password sign-in and sign-up. Without a site key (local, demo) no widget is shown.
- **Delete account.** Password plus typing DELETE. The server removes the profile photo, then deletes the auth user; every row is removed by `ON DELETE CASCADE`.
- **Backups.** Supabase's free plan has no backups, so the app asks people to download one monthly: `preferences.last_backup_at` is stamped by `/api/backup`, and Home shows a reminder 30 days after the last backup (or after sign-up). A backup restores into a brand-new account after the old one is deleted (tested).
- **Privacy.** `/privacy` is public (allowed in `proxy.ts`), linked from the login screen, the sign-up form and Account Settings. Contact: "reach out to Colin for help".
- **Also in Phase 3:** rotating login line (random per request), home-screen install guide (iPhone and Android, with a one-tap Install button where Chrome offers it), swipe-down to close sheets on phones, tappable months on the Monthly Trends chart, Australian dollar, and a little more space above the pinned header.

**Go-live order (Prod):** push the migration, deploy the code with the Turnstile site key set in Vercel, *then* turn on CAPTCHA and "Allow new users to sign up" in Supabase. Turning CAPTCHA on before the new code is live would block sign-in.

## Welcome introduction (2026-12-11)

A whimsical first-visit welcome in the voice of an eccentric sweet-factory owner (original wording, under 100 words): a silly opener, how to use the app, then the insights available. It opens on Home until the person taps "Let's go!" or closes it; `profiles.intro_seen_at` records that, so it shows once per account on any device. Accounts that existed before this change are marked as seen. In the demo, where everyone shares one account, the browser remembers instead (localStorage). Also fixed: opening any sheet no longer pushes the pinned header off screen (`globals.css`, scroll lock moved to the root), and the header sits 1.25rem below the safe area to clear Safari's frosted top edge.

## Password help (2026-12-11)

There's still no email reset (no domain to send from), and a Supabase recovery email can't help: its link signs the person in, but changing a password in the app needs the current one. So the owner sets a temporary password by hand:

    npm run user:reset:prod -- their@email.com

The command shows the account's name, join date and last sign-in so the owner can check it's really them, asks for RESET, then takes the temporary password hidden in the terminal (same rules as the app). It needs the Prod secret key, which lives only in the owner's gitignored `.env.production.local`. Data is untouched; the person signs in and picks their own password under Account Settings → Security. `npm run user:reset` does the same on Dev.
