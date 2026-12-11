"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type SignUpState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/password-input";
import { Turnstile } from "@/components/auth/turnstile";
import { keepValuesSubmit } from "@/hooks/use-keep-values-submit";
import { PASSWORD_MIN } from "@/lib/auth/password";

/** Create an account: name, email, password and the password again. */
export function SignUpForm({ open }: { open: boolean }) {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, undefined);
  const errors = state?.fieldErrors ?? {};

  if (!open || state?.full) {
    return (
      <div role="status" className="rounded-lg border border-border bg-surface p-4 text-center">
        <p className="text-body font-medium text-fg">Pocket Watch is full right now</p>
        <p className="mt-1 text-caption text-fg-muted">New accounts can&apos;t be created at the moment. Check back later.</p>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={keepValuesSubmit(action)} className="flex flex-col gap-4" noValidate>
      <Field label="Name" id="signup-name" error={errors.name}>
        <Input name="name" autoComplete="given-name" maxLength={50} className="h-12" required />
      </Field>
      <Field label="Email" id="signup-email" error={errors.email}>
        <Input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} className="h-12" required />
      </Field>
      <Field label="Password" id="signup-password" error={errors.password} hint={`At least ${PASSWORD_MIN} characters, with upper-case, lower-case and a number.`}>
        <PasswordInput name="password" autoComplete="new-password" required />
      </Field>
      <Field label="Retype password" id="signup-confirm" error={errors.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" required />
      </Field>
      <div className="rounded-md bg-background-secondary px-3 py-2.5 text-caption text-fg-secondary">
        <p>
          <span className="font-medium text-fg">There&apos;s no password reset yet.</span> Save your password in a password manager so you don&apos;t
          get locked out.
        </p>
        <p className="mt-1.5">
          Pocket Watch doesn&apos;t keep automatic backups, so download a copy of your data every month from Account Settings, then Data &amp;
          Backup.
        </p>
      </div>
      <Turnstile key={JSON.stringify(state)} action="signup" />
      {state?.error && !Object.keys(errors).length && (
        <p role="alert" className="text-caption font-medium text-expense">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" block loading={pending}>
        {pending ? "Creating your account…" : "Create account"}
      </Button>
      <p className="text-center text-caption text-fg-muted">
        By creating an account you agree to the{" "}
        <Link href="/privacy" className="font-medium text-fg underline underline-offset-2 hover:text-brand">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
