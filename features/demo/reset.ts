import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { publicEnv, serverEnv } from "@/lib/env";
import { todayInTimeZone } from "@/lib/dates/date-only";
import { validateBackup } from "@/features/backup/validate";
import { AVATAR_BUCKET } from "@/features/profile/avatar";
import { buildDemoBackup } from "./sample-data";
import { signInAsDemo } from "./session";

/**
 * Puts the demo back to its sample data: signs in as the demo account on a
 * throwaway client (so RLS and auth.uid() apply exactly as in the app) and
 * runs the same restore_backup used by Data & Backup — one transaction.
 */
export async function resetDemoData(now: Date = new Date()) {
  const backup = buildDemoBackup(todayInTimeZone(serverEnv.appTimeZone, now));
  const checked = validateBackup(backup);
  if (!checked.ok) throw new Error(`Demo sample data is invalid: ${checked.errors.join("; ")}`);

  const client = createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInError } = await signInAsDemo(client);
  if (signInError) throw new Error(`Demo sign-in failed (${signInError.code ?? signInError.status})`);

  try {
    const { data, error } = await client.rpc("restore_backup", { p_backup: checked.backup as never });
    if (error) throw new Error(`Demo restore failed: ${error.message}`);

    // Clear any profile photo left over from before demo mode.
    const { data: profile } = await client.from("profiles").select("id, avatar_path").maybeSingle();
    if (profile?.avatar_path) {
      await client.from("profiles").update({ avatar_path: null }).eq("id", profile.id);
      await client.storage.from(AVATAR_BUCKET).remove([profile.avatar_path]);
    }
    return data;
  } finally {
    await client.auth.signOut({ scope: "local" });
  }
}
