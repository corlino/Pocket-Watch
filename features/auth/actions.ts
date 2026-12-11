"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { ACTIVITY_COOKIE, HOME_PATH, LOGIN_PATH, activityCookieOptions } from "@/lib/auth/session";
import { requireUser } from "@/lib/auth/dal";
import { passwordProblem } from "@/lib/auth/password";
import { THEME_COOKIE } from "@/lib/theme";
import { DEMO_BLOCKED_MESSAGE, isDemo } from "@/lib/demo";
import { AVATAR_BUCKET } from "@/features/profile/avatar";
import { signInAsDemo } from "@/features/demo/session";
import { signupsOpen } from "./signups";
import { DELETE_CONFIRM_WORD } from "@/lib/auth/account";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type LoginState = { error?: string; fieldErrors?: Partial<Record<"email" | "password", string>> } | undefined;
export type SignUpState =
  | { error?: string; full?: boolean; fieldErrors?: Partial<Record<"name" | "email" | "password" | "confirm", string>> }
  | undefined;

const CAPTCHA_FIELD = "captchaToken";
const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
const CAPTCHA_PENDING = "We're still checking you're not a bot. Wait a moment and try again.";
const CAPTCHA_FAILED = "The bot check didn't go through. Please try again.";
const SIGNUPS_FULL = "Pocket Watch is full right now, so new accounts can't be created. Check back later.";

/** Only allow same-site relative paths as post-login destinations. */
function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next === LOGIN_PATH) return HOME_PATH;
  return next;
}

/**
 * The Turnstile token from the form. When Turnstile is configured, Supabase
 * Auth verifies it; an empty token means the check hasn't finished yet.
 */
function captchaToken(formData: FormData): { token?: string; pending: boolean } {
  const token = String(formData.get(CAPTCHA_FIELD) ?? "");
  if (!publicEnv.turnstileSiteKey) return { token: undefined, pending: false };
  return { token: token || undefined, pending: !token };
}

function isRateLimited(error: AuthError) {
  return error.status === 429 || error.code === "over_request_rate_limit";
}

const email = z.email("Enter a valid email address.").max(254).transform((v) => v.trim().toLowerCase());

const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email.").pipe(email),
  password: z.string().min(1, "Enter your password.").max(200),
  next: z.string().optional(),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) {
    const fieldErrors: NonNullable<NonNullable<LoginState>["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "email" || key === "password") && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Check the highlighted fields.", fieldErrors };
  }
  const captcha = captchaToken(formData);
  if (captcha.pending) return { error: CAPTCHA_PENDING };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { captchaToken: captcha.token },
  });

  if (error) {
    if (isRateLimited(error)) return { error: TOO_MANY };
    if (error.code === "captcha_failed") return { error: CAPTCHA_FAILED };
    if (error.code === "invalid_credentials" || error.status === 400) {
      return { error: "That email and password don't match. Try again." };
    }
    return { error: "We couldn't sign you in right now. Check your connection and try again." };
  }

  await startSession(supabase);
  redirect(safeNext(parsed.data.next));
}

const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(50, "Names can be up to 50 characters."),
    email: z.string().trim().min(1, "Enter your email.").pipe(email),
    password: z.string().max(200),
    confirm: z.string(),
  })
  .superRefine((v, ctx) => {
    const problem = passwordProblem(v.password);
    if (problem) ctx.addIssue({ code: "custom", path: ["password"], message: problem });
    else if (v.confirm !== v.password) ctx.addIssue({ code: "custom", path: ["confirm"], message: "Passwords don't match." });
  });

/**
 * Create an account with name, email and password. There is no email
 * verification (decisions.md), so the person is signed in straight away.
 * The database refuses the account if the cap has been reached.
 */
export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  if (isDemo) return { error: "Sign-up isn't available in the demo." };
  const parsed = signUpSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: NonNullable<NonNullable<SignUpState>["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof typeof fieldErrors;
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Check the highlighted fields.", fieldErrors };
  }
  const captcha = captchaToken(formData);
  if (captcha.pending) return { error: CAPTCHA_PENDING };

  const supabase = await createClient();
  if (!(await signupsOpen(supabase))) return { error: SIGNUPS_FULL, full: true };

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { captchaToken: captcha.token, data: { display_name: parsed.data.name } },
  });

  if (error) {
    if (isRateLimited(error)) return { error: TOO_MANY };
    if (error.code === "captcha_failed") return { error: CAPTCHA_FAILED };
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { error: "An account with that email already exists. Sign in instead.", fieldErrors: { email: "This email already has an account." } };
    }
    if (error.code === "weak_password") return { error: "Choose a stronger password.", fieldErrors: { password: "Choose a stronger password." } };
    if (error.code === "email_address_invalid" || error.code === "validation_failed") {
      return { error: "Check the highlighted fields.", fieldErrors: { email: "Enter a valid email address." } };
    }
    if (error.code === "signup_disabled") return { error: "New accounts can't be created right now. Check back later." };
    // The cap trigger surfaces as a generic database error; check why.
    if (!(await signupsOpen(supabase))) return { error: SIGNUPS_FULL, full: true };
    console.error("[auth] sign-up failed", error.code ?? error.status);
    return { error: "We couldn't create your account right now. Please try again." };
  }

  if (!data.session) {
    // Email confirmation is switched on in Supabase, which this app doesn't use.
    console.error("[auth] sign-up returned no session; is 'Confirm email' turned off in Supabase?");
    return { error: "Your account was created, but we couldn't sign you in. Try signing in." };
  }

  // The database gives every new account its profile; set the chosen name.
  const { error: nameError } = await supabase.from("profiles").update({ display_name: parsed.data.name }).eq("id", data.session.user.id);
  if (nameError) console.error("[auth] couldn't save display name", nameError.message);

  await startSession(supabase);
  redirect(HOME_PATH);
}

/** Post-sign-in: start the inactivity clock and apply the saved appearance on this device. */
async function startSession(supabase: Supabase) {
  const jar = await cookies();
  jar.set(ACTIVITY_COOKIE, "1", activityCookieOptions);
  const { data: prefs } = await supabase.from("preferences").select("appearance").maybeSingle();
  if (prefs?.appearance) {
    jar.set(THEME_COOKIE, prefs.appearance, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  }
}

/**
 * Demo deployments only: one-tap sign-in as the demo account, via a one-time
 * token minted and redeemed on the server (no password involved).
 */
export async function enterDemo(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!isDemo) return { error: "The demo isn't available here." };
  const next = formData.get("next");

  const supabase = await createClient();
  const { error } = await signInAsDemo(supabase);
  if (error) {
    console.error("[demo] sign-in failed", error.code ?? error.status);
    if (error.status === 429 || error.code === "over_request_rate_limit") {
      return { error: "The demo is busy right now. Wait a minute and try again." };
    }
    return { error: "We couldn't open the demo right now. Please try again." };
  }

  await startSession(supabase);
  redirect(safeNext(typeof next === "string" ? next : undefined));
}

/**
 * Checks the signed-in person's current password (with the bot check, since
 * this is a sign-in as far as Supabase is concerned). Returns an error
 * message, or null when the password is right.
 */
async function verifyPassword(supabase: Supabase, userEmail: string, password: string, formData: FormData): Promise<string | null> {
  const captcha = captchaToken(formData);
  if (captcha.pending) return CAPTCHA_PENDING;
  if (!userEmail) return "We couldn't check your password. Sign out, sign back in and try again.";
  const { error } = await supabase.auth.signInWithPassword({ email: userEmail, password, options: { captchaToken: captcha.token } });
  if (!error) return null;
  if (isRateLimited(error)) return TOO_MANY;
  if (error.code === "captcha_failed") return CAPTCHA_FAILED;
  return "wrong";
}

export type ChangePasswordState =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Partial<Record<"current" | "next" | "confirm", string>> }
  | undefined;

/**
 * FR-PRO-002 / FR-SEC-005. Re-verifies the current password before changing
 * it, so an unattended signed-in device can't be used to take over the account.
 */
export async function changePassword(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  if (isDemo) return { ok: false, error: DEMO_BLOCKED_MESSAGE };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fieldErrors: NonNullable<Extract<ChangePasswordState, { ok: false }>["fieldErrors"]> = {};
  if (!current) fieldErrors.current = "Enter your current password.";
  const problem = passwordProblem(next);
  if (problem) fieldErrors.next = problem;
  else if (next === current) fieldErrors.next = "Choose a password you aren't already using.";
  if (!fieldErrors.next && confirm !== next) fieldErrors.confirm = "Passwords don't match.";
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Check the highlighted fields.", fieldErrors };

  const { supabase, email: userEmail } = await requireUser();
  const verifyError = await verifyPassword(supabase, userEmail, current, formData);
  if (verifyError === "wrong") {
    return { ok: false, error: "Your current password isn't right.", fieldErrors: { current: "That password isn't right." } };
  }
  if (verifyError) return { ok: false, error: verifyError };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    console.error("[auth] password change failed", error.code ?? error.status);
    if (error.code === "weak_password") return { ok: false, error: "Choose a stronger password.", fieldErrors: { next: "Choose a stronger password." } };
    return { ok: false, error: "Your password couldn't be changed. Please try again." };
  }
  return { ok: true };
}

export type DeleteAccountState = { error: string; fieldErrors?: Partial<Record<"password" | "confirm", string>> } | undefined;

/**
 * Permanently deletes the signed-in account. Requires the current password
 * and typing DELETE. Removing the auth user deletes every row the account
 * owns (ON DELETE CASCADE); the profile photo is removed from Storage first.
 */
export async function deleteAccount(_prev: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  if (isDemo) return { error: DEMO_BLOCKED_MESSAGE };
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "").trim();

  const fieldErrors: NonNullable<NonNullable<DeleteAccountState>["fieldErrors"]> = {};
  if (!password) fieldErrors.password = "Enter your password.";
  if (confirm !== DELETE_CONFIRM_WORD) fieldErrors.confirm = `Type ${DELETE_CONFIRM_WORD} in capitals to confirm.`;
  if (Object.keys(fieldErrors).length) return { error: "Check the highlighted fields.", fieldErrors };

  const { supabase, userId, email: userEmail } = await requireUser();
  const verifyError = await verifyPassword(supabase, userEmail, password, formData);
  if (verifyError === "wrong") return { error: "That password isn't right.", fieldErrors: { password: "That password isn't right." } };
  if (verifyError) return { error: verifyError };

  // Profile photos live in a folder named after the account.
  const { data: files } = await supabase.storage.from(AVATAR_BUCKET).list(userId);
  if (files?.length) {
    const { error: removeError } = await supabase.storage.from(AVATAR_BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
    if (removeError) console.error("[auth] couldn't remove profile photo", removeError.message);
  }

  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) {
    console.error("[auth] account deletion failed", error.code ?? error.status);
    return { error: "Your account couldn't be deleted. Please try again." };
  }

  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(ACTIVITY_COOKIE);
  redirect(`${LOGIN_PATH}?deleted=1`);
}

export async function logout() {
  const supabase = await createClient();
  // Everyone in the demo shares one account, so only end this visitor's
  // session there; a real account signs out on every device.
  await supabase.auth.signOut(isDemo ? { scope: "local" } : undefined);
  (await cookies()).delete(ACTIVITY_COOKIE);
  redirect(LOGIN_PATH);
}
