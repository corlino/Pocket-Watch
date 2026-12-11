import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthPanel } from "./auth-panel";
import { DemoEntry } from "./demo-entry";
import { isDemo } from "@/lib/demo";
import { BrandMark } from "@/components/shared/brand-mark";
import { InstallInfoButton } from "@/components/install/install-guide";
import { signupsOpen } from "@/features/auth/signups";

export const metadata: Metadata = { title: isDemo ? "Demo" : "Sign in" };

const TAGLINES = [
  "It's Pocket Watchin' Time!",
  "Put some time into your dime!",
  "Money talks... it said Pocket Watch!",
  "I'm not a Pocket Watch, I'm a Pocket, Watch!",
  "Death is certain, Pockets are Watched?!",
];

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main id="main" className="relative flex min-h-dvh flex-col items-center overflow-x-clip px-4 pt-safe pb-safe">
      {/* Subtle teal glow — the only decorative gradient on the screen. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
      />
      <div className="relative flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark size={72} priority />
          {isDemo ? (
            <>
              <h1 className="mt-6 text-h2 font-semibold text-fg">Try Pocket Watch</h1>
              <p className="mt-2 text-body text-fg-muted">A simple, private way to track your spending, budgets and bills.</p>
            </>
          ) : (
            <>
              <Suspense fallback={<p className="mt-6 h-8 text-h2" aria-hidden />}>
                <Tagline />
              </Suspense>
              <p className="mt-2 text-body text-fg-muted">Welcome to Pocket Watch</p>
            </>
          )}
        </div>
        <Suspense fallback={isDemo ? <DemoEntry next={undefined} /> : <div className="h-96" aria-hidden />}>
          <AuthWithParams searchParams={searchParams} />
        </Suspense>
      </div>
      <footer className="relative flex flex-col items-center gap-1 pb-4">
        <InstallInfoButton />
        <Link href="/privacy" className="text-caption text-fg-muted underline-offset-2 hover:text-fg hover:underline">
          Privacy Policy
        </Link>
      </footer>
    </main>
  );
}

function randomTagline() {
  return TAGLINES[Math.floor(Math.random() * TAGLINES.length)];
}

/** A different line on each visit (picked per request, never at build time). */
async function Tagline() {
  await connection();
  const line = randomTagline();
  return <p className="mt-6 text-h2 font-semibold text-balance text-fg">{line}</p>;
}

async function AuthWithParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  if (isDemo) return <DemoEntry next={next} />;
  const open = await signupsOpen();
  return (
    <div className="flex flex-col gap-4">
      {params.deleted === "1" && (
        <p role="status" className="rounded-md border border-border bg-surface px-3 py-2.5 text-center text-caption text-fg-secondary">
          Your account and all its data have been deleted.
        </p>
      )}
      <AuthPanel next={next} signupsOpen={open} initialMode={params.mode === "signup" ? "signup" : "signin"} />
    </div>
  );
}
