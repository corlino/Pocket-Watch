"use client";

import * as React from "react";
import { CalendarSync, ChartPie, Plus, Sparkles, Target } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { markIntroSeen } from "@/features/profile/actions";

const DEMO_KEY = "pw-demo-intro-seen";

/**
 * First-visit welcome, in the voice of an eccentric sweet-factory owner:
 * a silly opener, how to use the app, then the insights it offers (under
 * 100 words). Shown once per account; in the demo, once per browser.
 */
function readDemoSeen(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false; // Storage blocked: just show it.
  }
}

export function WelcomeIntro({ show, demo }: { show: boolean; demo: boolean }) {
  const [dismissed, setDismissed] = React.useState(false);
  // In the demo, "seen" lives in this browser. The server can't know, so it
  // renders nothing and the browser decides after loading.
  const demoSeen = React.useSyncExternalStore(
    () => () => {},
    () => (demo ? readDemoSeen() : false),
    () => demo,
  );
  const open = show && !dismissed && !demoSeen;

  const close = () => {
    setDismissed(true);
    if (demo) {
      try {
        localStorage.setItem(DEMO_KEY, "1");
      } catch {
        // Ignore: worst case it shows again next visit.
      }
    } else {
      void markIntroSeen();
    }
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && close()}>
      <SheetContent title="Welcome to the Pocket Watch factory!" size="sm">
        <div className="flex flex-col gap-5 text-body text-fg-secondary">
          <p className="flex gap-2.5">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <span>
              Step inside, step inside! Wipe your boots, mind the fizzy receipts and hold on to your hat: in here, every penny gets a golden
              ticket.
            </span>
          </p>

          <section>
            <h3 className="text-caption font-semibold tracking-wide text-fg uppercase">How it works</h3>
            <ul className="mt-2 flex flex-col gap-2">
              <Item icon={Plus}>Tap the big + to add income or spending.</Item>
              <Item icon={CalendarSync}>Switch on Recurring and bills add themselves, like magic.</Item>
              <Item icon={Target}>Set budgets so no category gobbles more than its share.</Item>
            </ul>
          </section>

          <section>
            <h3 className="text-caption font-semibold tracking-wide text-fg uppercase">Treats inside</h3>
            <ul className="mt-2 flex flex-col gap-2">
              <Item icon={ChartPie}>
                Monthly cash flow, savings rate, spending by category, budget progress and trends over time. Find them on Home, Budget and
                Analytics.
              </Item>
            </ul>
          </section>

          <Button size="lg" block onClick={close}>
            Let&apos;s go!
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Item({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-brand/15 text-brand">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}
