/**
 * Set a temporary password for someone who is locked out (docs/decisions.md
 * "Password help"). There's no email reset, so the owner does this by hand:
 *
 *   npm run user:reset:prod -- their@email.com
 *
 * It shows who the account belongs to so you can check it's really them,
 * asks you to type RESET, then takes the new password in this terminal
 * (hidden; never written to disk or logged). Their data is untouched; they
 * sign in with it and choose their own under Account Settings → Security.
 * Needs SUPABASE_SECRET_KEY, which only the owner holds.
 */
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";
import { passwordProblem, PASSWORD_MIN } from "../lib/auth/password";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage: npm run user:reset:prod -- their@email.com");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in the env file.");
  process.exit(1);
}

// One reader for the whole run, so piped answers aren't lost between questions.
const tty = Boolean(process.stdin.isTTY);
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: tty });
const lines = rl[Symbol.asyncIterator]();
let hiding = false;
if (tty) {
  const r = rl as unknown as { _writeToOutput: (s: string) => void };
  const write = r._writeToOutput.bind(rl);
  r._writeToOutput = (s: string) => {
    if (!hiding) write(s);
    else if (s.includes("\n") || s.includes("\r")) write("\n");
  };
}

/** One prompt; typing is hidden when `hidden` and this is a real terminal. */
async function ask(prompt: string, hidden = false): Promise<string> {
  process.stdout.write(prompt);
  hiding = hidden;
  const next = await lines.next();
  hiding = false;
  if (!tty) process.stdout.write("\n");
  if (next.done) {
    console.log("\nNothing changed.");
    process.exit(0);
  }
  return next.value;
}

const fmt = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" }) : "never";

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

// Pocket Watch is capped at a few hundred accounts, so one large page covers everyone.
const { data: list, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
if (listError) {
  console.error(`Could not reach Supabase: ${listError.message}`);
  process.exit(1);
}
const user = list.users.find((u) => u.email?.toLowerCase() === email);
if (!user) {
  console.error(`No account uses ${email} on ${new URL(url).host}. Check the spelling, or ask which email they signed up with.`);
  process.exit(1);
}

const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();

console.log(`Project:     ${new URL(url).host}`);
console.log(`Account:     ${user.email}`);
console.log(`Name:        ${profile?.display_name ?? "(no profile)"}`);
console.log(`Joined:      ${fmt(user.created_at)}`);
console.log(`Last sign-in: ${fmt(user.last_sign_in_at)}`);
console.log("\nCheck this is really them (ask their name or roughly when they joined) before going on.");

if ((await ask("Type RESET to set a temporary password: ")).trim() !== "RESET") {
  console.log("Nothing changed.");
  rl.close();
  process.exit(0);
}

console.log(`\nRequirements: ${PASSWORD_MIN}+ characters with upper-case, lower-case and a number.`);
let password = "";
for (;;) {
  password = await ask("Temporary password: ", true);
  const problem = passwordProblem(password);
  if (problem) {
    console.log(problem);
    continue;
  }
  if ((await ask("Confirm password: ", true)) !== password) {
    console.log("Passwords didn't match. Try again.");
    continue;
  }
  break;
}

rl.close();
const { error } = await supabase.auth.admin.updateUserById(user.id, { password });
if (error) {
  console.error(`Could not update the password: ${error.message}`);
  process.exit(1);
}
console.log(`\nDone. Send ${profile?.display_name ?? "them"} the temporary password privately (not by email to the same address if it may be compromised).`);
console.log("Ask them to sign in and change it under Account Settings → Security.");
