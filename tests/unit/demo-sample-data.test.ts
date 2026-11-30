import { describe, expect, it } from "vitest";
import { buildDemoBackup } from "@/features/demo/sample-data";
import { validateBackup } from "@/features/backup/validate";
import type { IsoDate } from "@/lib/dates/date-only";

describe("demo sample data", () => {
  for (const today of ["2026-11-30", "2027-01-01", "2027-02-28", "2027-07-31"] as IsoDate[]) {
    it(`is a valid backup with a full year up to ${today}`, () => {
      const backup = buildDemoBackup(today);
      const result = validateBackup(backup);
      expect(result.ok ? [] : result.errors).toEqual([]);

      const dates = backup.data.transactions.map((t) => t.transaction_date);
      expect(dates.every((d) => d <= today)).toBe(true);
      // Covers 12 calendar months, including the current one.
      expect(new Set(dates.map((d) => d.slice(0, 7))).size).toBe(12);
      expect(dates.some((d) => d.slice(0, 7) === today.slice(0, 7))).toBe(true);
      // Schedules resume after today, so nothing is generated twice.
      expect(backup.data.recurring_schedules.every((s) => s.next_scheduled_date > today)).toBe(true);
      expect(backup.data.budgets.some((b) => b.period_identifier === today.slice(0, 7))).toBe(true);
    });
  }

  it("tells the same story every night", () => {
    expect(buildDemoBackup("2026-11-30" as IsoDate)).toEqual(buildDemoBackup("2026-11-30" as IsoDate));
  });
});
