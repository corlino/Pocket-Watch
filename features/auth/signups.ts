import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/demo";

/**
 * Are new accounts allowed? True while the number of accounts is below the
 * cap in private.app_settings (raise it from the Supabase dashboard). The
 * database trigger enforces the cap regardless; this only lets the sign-up
 * screen say "full" up front.
 */
export async function signupsOpen(client?: Awaited<ReturnType<typeof createClient>>): Promise<boolean> {
  if (isDemo) return false;
  const supabase = client ?? (await createClient());
  const { data, error } = await supabase.rpc("signups_open");
  if (error) {
    console.error("[auth] signups_open failed", error.message);
    return true;
  }
  return data !== false;
}
