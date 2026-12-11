import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/dal";

/** Days between the reminders to download a backup. */
export const BACKUP_REMINDER_DAYS = 30;

/**
 * When the signed-in person last downloaded a full backup, and whether a
 * reminder is due: 30 days after the last backup, or 30 days after the
 * account was created if they've never made one (no nagging on day one).
 */
export const getBackupStatus = cache(async () => {
  // requireUser defers to request time, so reading the clock after it is safe.
  const { supabase } = await requireUser();
  const now = new Date();
  const { data } = await supabase.from("preferences").select("last_backup_at, created_at").maybeSingle();
  const lastBackupAt = data?.last_backup_at ?? null;
  const since = new Date(lastBackupAt ?? data?.created_at ?? now.toISOString());
  const due = now.getTime() - since.getTime() > BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
  return { lastBackupAt, due };
});
