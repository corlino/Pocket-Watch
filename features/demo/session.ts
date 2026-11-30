import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env";

/**
 * Signs `client` in as the demo account without a password: the secret-key
 * client mints a one-time magic-link token (no email is sent) and `client`
 * redeems it straight away. Only ever called on demo deployments.
 */
export async function signInAsDemo(client: SupabaseClient<Database>): Promise<{ error: { code?: string; status?: number } | null }> {
  const { data, error } = await createAdminClient().auth.admin.generateLink({
    type: "magiclink",
    email: serverEnv.adminAuthEmail,
  });
  if (error || !data.properties?.hashed_token) return { error: error ?? { code: "no_token" } };

  const { error: verifyError } = await client.auth.verifyOtp({ type: "email", token_hash: data.properties.hashed_token });
  return { error: verifyError };
}
