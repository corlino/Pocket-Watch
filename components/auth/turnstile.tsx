"use client";

import * as React from "react";
import { publicEnv } from "@/lib/env";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile failed to load")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Cloudflare Turnstile bot check. Usually invisible: it only shows a box when
 * Cloudflare wants the person to tick it. The token lands in a hidden
 * "captchaToken" field inside the surrounding form, and Supabase Auth checks
 * it. Tokens are single-use, so give this a new `key` after every submit to
 * get a fresh one. Renders nothing when no site key is configured.
 */
export function Turnstile({ action }: { action: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [failed, setFailed] = React.useState(false);
  const siteKey = publicEnv.turnstileSiteKey;

  React.useEffect(() => {
    if (!siteKey || !ref.current) return;
    let id: string | undefined;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !ref.current) return;
        id = api.render(ref.current, {
          sitekey: siteKey,
          action,
          theme: "auto",
          size: "flexible",
          appearance: "interaction-only",
          "response-field-name": "captchaToken",
          "error-callback": () => setFailed(true),
        });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, action]);

  if (!siteKey) return null;
  return (
    <div className="flex flex-col gap-1">
      <div ref={ref} />
      {failed && (
        <p role="alert" className="text-caption text-expense">
          The bot check couldn&apos;t load. Check your connection, then refresh the page.
        </p>
      )}
    </div>
  );
}
