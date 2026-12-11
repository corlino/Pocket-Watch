import { requireUser } from "@/lib/auth/dal";
import { isDemo } from "@/lib/demo";
import { WelcomeIntro } from "./welcome-intro";

/** Shows the welcome once: until the account has closed it (demo: per browser). */
export async function WelcomeGate() {
  if (isDemo) return <WelcomeIntro show demo />;
  const { supabase, userId } = await requireUser();
  const { data } = await supabase.from("profiles").select("intro_seen_at").eq("id", userId).maybeSingle();
  return <WelcomeIntro show={Boolean(data) && !data?.intro_seen_at} demo={false} />;
}
