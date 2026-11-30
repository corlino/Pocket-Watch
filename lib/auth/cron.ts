import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { serverEnv } from "@/lib/env";

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`; compare in constant time. */
export function isCronAuthorized(request: NextRequest): boolean {
  const expected = Buffer.from(`Bearer ${serverEnv.cronSecret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
