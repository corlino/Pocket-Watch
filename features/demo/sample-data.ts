/**
 * Sample data for the public demo. Builds a complete Pocket Watch backup
 * (the same format as Data & Backup) covering the 12 months up to `today`,
 * so the nightly reset can load it with the existing restore_backup function.
 *
 * Everything is relative to `today`, so "this month" is never empty, and a
 * fixed seed keeps the story the same from night to night.
 */
import { daysInMonth, fromParts, monthKey, monthRange, parts, shiftMonth, type IsoDate } from "@/lib/dates/date-only";
import { nextOccurrence } from "@/lib/dates/recurrence";
import type { Backup } from "@/features/backup/validate";

type Kind = "income" | "expense";
type Color = "cyan" | "yellow" | "mint" | "coral" | "purple" | "blue" | "muted";

const CATEGORIES: { key: string; name: string; type: Kind; icon: string; color: Color }[] = [
  { key: "housing", name: "Housing", type: "expense", icon: "house", color: "cyan" },
  { key: "groceries", name: "Groceries", type: "expense", icon: "shopping-basket", color: "mint" },
  { key: "transport", name: "Transportation", type: "expense", icon: "car-front", color: "purple" },
  { key: "dining", name: "Dining & Restaurants", type: "expense", icon: "utensils", color: "yellow" },
  { key: "entertainment", name: "Entertainment", type: "expense", icon: "ticket", color: "coral" },
  { key: "shopping", name: "Shopping", type: "expense", icon: "shopping-bag", color: "blue" },
  { key: "utilities", name: "Utilities", type: "expense", icon: "zap", color: "yellow" },
  { key: "health", name: "Healthcare", type: "expense", icon: "heart-pulse", color: "coral" },
  { key: "care", name: "Personal Care", type: "expense", icon: "sparkles", color: "purple" },
  { key: "subscriptions", name: "Subscriptions", type: "expense", icon: "repeat", color: "cyan" },
  { key: "travel", name: "Travel", type: "expense", icon: "plane", color: "blue" },
  { key: "education", name: "Education", type: "expense", icon: "graduation-cap", color: "mint" },
  { key: "other-expense", name: "Other Expenses", type: "expense", icon: "circle-ellipsis", color: "muted" },
  { key: "salary", name: "Salary", type: "income", icon: "briefcase", color: "mint" },
  { key: "freelance", name: "Freelance", type: "income", icon: "laptop", color: "cyan" },
  { key: "investments", name: "Investments", type: "income", icon: "chart-line", color: "blue" },
  { key: "gifts", name: "Gifts", type: "income", icon: "gift", color: "purple" },
  { key: "bonuses", name: "Bonuses", type: "income", icon: "badge-dollar-sign", color: "yellow" },
  { key: "other-income", name: "Other Income", type: "income", icon: "circle-plus", color: "muted" },
];

/** Monthly bills and pay, generated as "recurring" transactions with live schedules. */
const SCHEDULES: { key: string; category: string; type: Kind; amount: string; description: string; day: number; subscription?: boolean }[] = [
  { key: "pay-1", category: "salary", type: "income", amount: "2450.00", description: "Paycheque", day: 1 },
  { key: "pay-15", category: "salary", type: "income", amount: "2450.00", description: "Paycheque", day: 15 },
  { key: "rent", category: "housing", type: "expense", amount: "1850.00", description: "Rent", day: 1 },
  { key: "hydro", category: "utilities", type: "expense", amount: "68.40", description: "Hydro", day: 18 },
  { key: "internet", category: "utilities", type: "expense", amount: "75.00", description: "Home internet", day: 9 },
  { key: "phone", category: "utilities", type: "expense", amount: "55.00", description: "Phone plan", day: 12 },
  { key: "gym", category: "health", type: "expense", amount: "49.99", description: "Gym membership", day: 3 },
  { key: "video", category: "subscriptions", type: "expense", amount: "18.99", description: "Video streaming", day: 7, subscription: true },
  { key: "music", category: "subscriptions", type: "expense", amount: "11.99", description: "Music streaming", day: 21, subscription: true },
  { key: "cloud", category: "subscriptions", type: "expense", amount: "3.99", description: "Cloud storage", day: 26, subscription: true },
];

/** Everyday spending: [category, description pool, min, max, times per month]. */
const EVERYDAY: [string, string[], number, number, number][] = [
  ["groceries", ["Grocery run", "Farmers market", "Weekly groceries", "Bulk store"], 28, 165, 6],
  ["dining", ["Coffee", "Lunch with friends", "Takeout", "Brunch", "Dinner out"], 6, 78, 7],
  ["transport", ["Gas", "Transit top-up", "Parking", "Rideshare"], 9, 72, 4],
  ["shopping", ["Clothing", "Household items", "Books", "Electronics accessory"], 18, 140, 2],
  ["entertainment", ["Movie night", "Concert tickets", "Board game café", "Bowling"], 14, 95, 2],
  ["care", ["Haircut", "Pharmacy", "Skincare"], 12, 60, 1],
];

const BUDGETS: [string, string][] = [
  ["groceries", "650.00"],
  ["dining", "300.00"],
  ["transport", "220.00"],
  ["shopping", "200.00"],
  ["entertainment", "150.00"],
  ["subscriptions", "40.00"],
];

/** Small deterministic PRNG (mulberry32) so the demo tells the same story each night. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic UUID-shaped id from the PRNG (version 4 / variant bits set). */
function makeId(rand: () => number): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(rand() * 16).toString(16));
  hex[12] = "4";
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const h = hex.join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const money = (n: number) => n.toFixed(2);

export const DEMO_DISPLAY_NAME = "Alex Morgan";

export function buildDemoBackup(today: IsoDate, seed = 20261130): Backup {
  const rand = seeded(seed);
  const between = (min: number, max: number) => min + rand() * (max - min);
  const pick = <T,>(items: T[]) => items[Math.floor(rand() * items.length)];

  const firstMonth = shiftMonth(monthKey(today), -11);
  const start = monthRange(firstMonth).start;
  const { year: startYear, month: startMonth } = parts(start);

  const categories = CATEGORIES.map((c, i) => ({
    id: makeId(rand),
    name: c.name,
    category_type: c.type,
    icon: c.icon,
    color: c.color,
    is_archived: false,
    sort_order: c.type === "expense" ? i + 1 : i - 12,
  }));
  const categoryId = new Map(CATEGORIES.map((c, i) => [c.key, categories[i].id]));
  const cat = (key: string) => categoryId.get(key)!;

  const transactions: Backup["data"]["transactions"] = [];
  const recurring_schedules: Backup["data"]["recurring_schedules"] = [];

  for (const s of SCHEDULES) {
    const id = makeId(rand);
    const first = fromParts(startYear, startMonth, Math.min(s.day, daysInMonth(startYear, startMonth)));
    let d = first;
    while (d <= today) {
      transactions.push({
        id: makeId(rand),
        transaction_type: s.type,
        category_id: cat(s.category),
        amount: s.amount,
        description: s.description,
        notes: null,
        transaction_date: d,
        recurring_schedule_id: id,
        scheduled_for: d,
        source: "recurring",
      });
      d = nextOccurrence("monthly", s.day, d);
    }
    recurring_schedules.push({
      id,
      transaction_type: s.type,
      category_id: cat(s.category),
      amount: s.amount,
      description: s.description,
      notes: null,
      recurrence_interval: "monthly",
      original_start_date: first,
      next_scheduled_date: d, // first occurrence after today; the daily job takes over
      anchor_day_of_month: s.day,
      is_active: true,
      is_subscription: s.subscription ?? false,
      icon: null,
    });
  }

  const manual = (type: Kind, key: string, amount: number, description: string, date: IsoDate, notes: string | null = null) => {
    transactions.push({
      id: makeId(rand),
      transaction_type: type,
      category_id: cat(key),
      amount: money(amount),
      description,
      notes,
      transaction_date: date,
      recurring_schedule_id: null,
      scheduled_for: null,
      source: "manual",
    });
  };

  const budgets: Backup["data"]["budgets"] = [];

  for (let m = 0; m < 12; m++) {
    const key = shiftMonth(firstMonth, m);
    const year = Number(key.slice(0, 4));
    const month = Number(key.slice(5, 7));
    const lastDay = key === monthKey(today) ? parts(today).day : daysInMonth(year, month);
    const day = () => fromParts(year, month, 1 + Math.floor(rand() * lastDay));
    // December spends more; summer travels.
    const season = month === 12 ? 1.35 : month === 7 || month === 8 ? 1.15 : 1;

    for (const [key2, pool, min, max, perMonth] of EVERYDAY) {
      const count = Math.max(1, Math.round((perMonth * lastDay) / daysInMonth(year, month) * between(0.8, 1.25)));
      for (let i = 0; i < count; i++) manual("expense", key2, between(min, max) * season, pick(pool), day());
    }

    if (rand() < 0.45) manual("income", "freelance", between(300, 1200), pick(["Logo design", "Website update", "Photo editing"]), day());
    if (rand() < 0.25) manual("expense", "health", between(40, 180), pick(["Dentist", "Physio", "Eye exam"]), day());
    if (month === 7) manual("expense", "travel", 642.18, "Flights to Montréal", fromParts(year, month, Math.min(6, lastDay)), "Summer trip");
    if (month === 8 && lastDay >= 14) manual("expense", "travel", 389.5, "Hotel", fromParts(year, month, 14));
    if (month === 12) manual("expense", "shopping", 286.4, "Holiday gifts", fromParts(year, month, Math.min(12, lastDay)));
    if (month === 12 && lastDay >= 20) manual("income", "bonuses", 1500, "Year-end bonus", fromParts(year, month, 20));
    if (month === 9) manual("expense", "education", 219, "Online course", fromParts(year, month, Math.min(4, lastDay)));
    if (m % 3 === 2) manual("income", "investments", between(40, 90), "Dividend", fromParts(year, month, Math.min(28, lastDay)));
    if (month === 3 && lastDay >= 22) manual("income", "gifts", 100, "Birthday gift", fromParts(year, month, 22));

    for (const [key2, amount] of BUDGETS) {
      budgets.push({ id: makeId(rand), category_id: cat(key2), allocated_amount: amount, period_type: "monthly", period_identifier: key });
    }
  }

  budgets.push({ id: makeId(rand), category_id: cat("travel"), allocated_amount: "1500.00", period_type: "yearly", period_identifier: String(parts(today).year) });

  transactions.sort((a, b) => (a.transaction_date < b.transaction_date ? -1 : a.transaction_date > b.transaction_date ? 1 : 0));

  return {
    format: "pocket-watch-backup",
    version: 1,
    exported_at: new Date(`${today}T12:00:00Z`).toISOString(),
    data: {
      profile: { display_name: DEMO_DISPLAY_NAME },
      preferences: { currency_display: "CAD", date_format: "MM/DD/YYYY", number_format: "comma-dot", appearance: "dark" },
      categories,
      recurring_schedules,
      transactions,
      budgets,
    },
  };
}
