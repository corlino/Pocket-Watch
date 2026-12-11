"use client";

import { startTransition, type FormEvent } from "react";

/**
 * React 19 clears a <form action={...}> after every submit, so a person who
 * mistypes one field has to retype them all. Submitting through this handler
 * runs the same action without the reset, so what they typed stays put.
 */
export function keepValuesSubmit(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}
