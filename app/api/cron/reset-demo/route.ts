import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/auth/cron";
import { isDemo } from "@/lib/demo";
import { resetDemoData } from "@/features/demo/reset";

/**
 * Nightly demo reset, invoked by Vercel Cron. Does nothing (404) unless this
 * deployment is the public demo, so the shared vercel.json is safe in production.
 */
export async function GET(request: NextRequest) {
  if (!isDemo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const counts = await resetDemoData();
    console.info("[cron] demo reset", counts);
    return NextResponse.json({ ok: true, counts });
  } catch (error) {
    console.error("[cron] demo reset failed", error);
    return NextResponse.json({ ok: false, error: "Reset failed" }, { status: 500 });
  }
}
