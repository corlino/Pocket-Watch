"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { enterDemo, type LoginState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

/** Demo deployments: one tap signs in as the demo account (no password field). */
export function DemoEntry({ next }: { next: string | undefined }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(enterDemo, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      {next && <input type="hidden" name="next" value={next} />}
      <Button type="submit" size="lg" block loading={pending}>
        {pending ? "Opening the demo…" : "Enter demo"}
        {!pending && <ArrowRight aria-hidden />}
      </Button>
      {state?.error && (
        <p role="alert" className="text-center text-caption font-medium text-expense">
          {state.error}
        </p>
      )}
      <p className="text-center text-caption text-fg-muted">No sign-up needed. Everything is sample data and resets every night.</p>
    </form>
  );
}
