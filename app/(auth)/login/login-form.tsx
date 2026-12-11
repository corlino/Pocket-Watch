"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/password-input";
import { Turnstile } from "@/components/auth/turnstile";
import { keepValuesSubmit } from "@/hooks/use-keep-values-submit";
import { useDesktopAutoFocus } from "@/hooks/use-desktop-autofocus";

export function LoginForm({ next }: { next: string | undefined }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  const emailRef = useDesktopAutoFocus<HTMLInputElement>();
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} onSubmit={keepValuesSubmit(action)} className="flex flex-col gap-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="Email" id="login-email" error={errors.email}>
        <Input ref={emailRef} name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="h-12" required />
      </Field>
      <Field label="Password" id="login-password" error={errors.password}>
        <PasswordInput name="password" autoComplete="current-password" required />
      </Field>
      {/* A fresh widget (and token) after every attempt. */}
      <Turnstile key={JSON.stringify(state)} action="login" />
      {state?.error && !Object.keys(errors).length && (
        <p role="alert" className="text-caption font-medium text-expense">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" block loading={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
