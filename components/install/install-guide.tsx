"use client";

import * as React from "react";
import { AlignLeft, CheckCircle2, Download, EllipsisVertical, Info, Smartphone, SquarePlus, Share } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ProfileMenuButton } from "@/components/profile/profile-menu-item";

type Platform = "iphone" | "android";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// Chrome on Android fires this once, early, when the app can be installed.
// Keep it so the guide can offer a one-tap Install button later.
let deferredPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as InstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    listeners.forEach((l) => l());
  });
}

function useInstallPrompt() {
  return React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => deferredPrompt,
    () => null,
  );
}

function detectPlatform(): Platform {
  return /android/i.test(navigator.userAgent) ? "android" : "iphone";
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/**
 * "Add to Home Screen" instructions for iPhone and Android, in a sheet.
 * Opens on the visitor's own platform; on Android Chrome it also offers a
 * one-tap Install button when the browser allows it.
 */
export function InstallGuide({ trigger }: { trigger: React.ReactNode }) {
  const [platform, setPlatform] = React.useState<Platform>("iphone");
  const [installed, setInstalled] = React.useState(false);

  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) return;
        setPlatform(detectPlatform());
        setInstalled(isStandalone());
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent title="Add to your home screen" description="Open Pocket Watch like an app, full screen, with one tap.">
        <div className="flex flex-col gap-4">
          {installed && (
            <p className="flex items-center gap-2 rounded-md bg-brand/12 px-3 py-2.5 text-caption font-medium text-fg">
              <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden />
              You&apos;re already using Pocket Watch from your home screen.
            </p>
          )}
          <SegmentedControl<Platform>
            aria-label="Phone type"
            value={platform}
            onValueChange={setPlatform}
            options={[
              { value: "iphone", label: "iPhone" },
              { value: "android", label: "Android" },
            ]}
          />
          {platform === "iphone" ? <IphoneSteps /> : <AndroidSteps />}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function IphoneSteps() {
  return (
    <div className="flex flex-col gap-4">
      <Steps
        steps={[
          { icon: Smartphone, text: <>Open Pocket Watch in <strong>Safari</strong>.</> },
          {
            icon: AlignLeft,
            text: (
              <>
                Tap the <Kbd icon={AlignLeft} label="Menu" /> button beside the address bar.
              </>
            ),
          },
          { icon: Share, text: <>Tap <strong>Share</strong>.</> },
          {
            icon: SquarePlus,
            text: (
              <>
                Tap <strong>Add to Home Screen</strong>. If you don&apos;t see it, tap <strong>More</strong> or scroll down.
              </>
            ),
          },
          { icon: CheckCircle2, text: <>Leave <strong>Open as Web App</strong> on, then tap <strong>Add</strong>.</> },
        ]}
      />
      <Note>
        Older iPhone? Tap the <Kbd icon={Share} label="Share" /> button at the bottom of Safari, then <strong>Add to Home Screen</strong>.
      </Note>
      <Note>
        Using Chrome on iPhone? Tap <Kbd icon={Share} label="Share" /> in the address bar, then <strong>Add to Home Screen</strong>.
      </Note>
    </div>
  );
}

function AndroidSteps() {
  const prompt = useInstallPrompt();
  const [pending, setPending] = React.useState(false);
  return (
    <div className="flex flex-col gap-4">
      {prompt && (
        <Button
          size="lg"
          block
          loading={pending}
          onClick={async () => {
            setPending(true);
            try {
              await prompt.prompt();
              await prompt.userChoice;
            } finally {
              deferredPrompt = null;
              listeners.forEach((l) => l());
              setPending(false);
            }
          }}
        >
          <Download aria-hidden />
          Install Pocket Watch
        </Button>
      )}
      <Steps
        steps={[
          { icon: Smartphone, text: <>Open Pocket Watch in <strong>Chrome</strong>.</> },
          { icon: EllipsisVertical, text: <>Tap the <Kbd icon={EllipsisVertical} label="Menu" /> menu at the top right.</> },
          { icon: SquarePlus, text: <>Tap <strong>Add to home screen</strong> or <strong>Install app</strong>.</> },
          { icon: CheckCircle2, text: <>Tap <strong>Install</strong> to confirm.</> },
        ]}
      />
      <Note>Using Samsung Internet? Tap the menu at the bottom, then <strong>Add page to</strong>, then <strong>Home screen</strong>.</Note>
    </div>
  );
}

function Steps({ steps }: { steps: { icon: React.ComponentType<{ className?: string }>; text: React.ReactNode }[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {steps.map(({ icon: Icon, text }, i) => (
        <li key={i} className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-3">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-brand/15 text-caption font-semibold text-brand">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1 text-body text-fg-secondary [&_strong]:font-semibold [&_strong]:text-fg">{text}</span>
          <Icon className="size-5 shrink-0 text-fg-muted" aria-hidden />
        </li>
      ))}
    </ol>
  );
}

function Kbd({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <span className="mx-0.5 inline-flex translate-y-0.5 items-center rounded border border-border bg-surface-secondary px-1 py-0.5 align-baseline text-fg">
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md bg-background-secondary px-3 py-2.5 text-caption text-fg-secondary [&_strong]:font-semibold [&_strong]:text-fg">{children}</p>;
}

/** The round info button centred at the bottom of the login screen. */
export function InstallInfoButton({ className }: { className?: string }) {
  return (
    <InstallGuide
      trigger={
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-caption font-medium text-fg-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-brand",
            className,
          )}
        >
          <Info className="size-5" aria-hidden />
          Add to home screen
        </button>
      }
    />
  );
}

/** Account settings entry that opens the guide. */
export function InstallGuideMenuItem() {
  return <InstallGuide trigger={<ProfileMenuButton icon={Smartphone} title="Add to Home Screen" description="Open Pocket Watch like an app on iPhone or Android" />} />;
}
