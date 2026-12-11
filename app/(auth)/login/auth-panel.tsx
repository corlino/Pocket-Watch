"use client";

import * as React from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { LoginForm } from "./login-form";
import { SignUpForm } from "./sign-up-form";

type Mode = "signin" | "signup";

/** Sign in or create an account, switched with a segmented control. */
export function AuthPanel({ next, signupsOpen, initialMode = "signin" }: { next: string | undefined; signupsOpen: boolean; initialMode?: Mode }) {
  const [mode, setMode] = React.useState<Mode>(initialMode);
  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl<Mode>
        aria-label="Sign in or create an account"
        value={mode}
        onValueChange={setMode}
        options={[
          { value: "signin", label: "Sign in" },
          { value: "signup", label: "Create account" },
        ]}
      />
      {mode === "signin" ? <LoginForm next={next} /> : <SignUpForm open={signupsOpen} />}
    </div>
  );
}
