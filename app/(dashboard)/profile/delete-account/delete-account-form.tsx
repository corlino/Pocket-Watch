"use client";

import { useActionState, useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/password-input";
import { Turnstile } from "@/components/auth/turnstile";
import { keepValuesSubmit } from "@/hooks/use-keep-values-submit";
import { deleteAccount, type DeleteAccountState } from "@/features/auth/actions";
import { DELETE_CONFIRM_WORD } from "@/lib/auth/account";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<DeleteAccountState, FormData>(deleteAccount, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state?.fieldErrors ?? {};

  useEffect(() => {
    if (!state) return;
    toast.error(state.error);
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={action} onSubmit={keepValuesSubmit(action)} noValidate className="flex flex-col gap-4">
      <Field label="Your password" id="delete-password" error={errors.password}>
        <PasswordInput name="password" autoComplete="current-password" required />
      </Field>
      <Field label={`Type ${DELETE_CONFIRM_WORD} to confirm`} id="delete-confirm" error={errors.confirm}>
        <Input name="confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} className="h-12" required />
      </Field>
      <Turnstile key={JSON.stringify(state)} action="delete_account" />
      <Button type="submit" variant="destructive-solid" size="lg" loading={pending} className="md:self-start">
        <Trash2 aria-hidden />
        {pending ? "Deleting…" : "Delete my account"}
      </Button>
    </form>
  );
}
