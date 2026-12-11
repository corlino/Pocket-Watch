import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";

export const metadata: Metadata = { title: "Privacy Policy" };

const UPDATED = "December 10, 2026";

/** Public: readable before and after signing in. */
export default function PrivacyPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-2xl px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)] md:px-8">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-body font-medium text-fg-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to Pocket Watch
      </Link>

      <header className="mt-4 flex items-center gap-3">
        <BrandMark size={40} />
        <div>
          <h1 className="text-h2 font-semibold text-fg">Privacy Policy</h1>
          <p className="text-caption text-fg-muted">Last updated {UPDATED}</p>
        </div>
      </header>

      <div className="mt-8 flex flex-col gap-7 text-body text-fg-secondary [&_h2]:text-h4 [&_h2]:font-semibold [&_h2]:text-fg [&_li]:mt-1 [&_strong]:font-semibold [&_strong]:text-fg [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        <p>
          Pocket Watch is a free personal budgeting app run by one person, Colin. This page explains, in plain language, what the app stores,
          how it&apos;s protected and what you can do with it.
        </p>

        <section>
          <h2>The short version</h2>
          <ul>
            <li>Your financial records are yours. They&apos;re only shown to you when you&apos;re signed in.</li>
            <li>No ads, no tracking, and your data is never sold or shared for marketing.</li>
            <li>You can download all of your data, or delete your account and everything in it, at any time.</li>
            <li>
              <strong>There are no automatic backups.</strong> Please download a backup of your data every month.
            </li>
          </ul>
        </section>

        <section>
          <h2>What Pocket Watch stores</h2>
          <ul>
            <li>
              <strong>Your account:</strong> your name, email address and password. Passwords are stored securely hashed, so nobody (Colin
              included) can see them.
            </li>
            <li>
              <strong>What you enter:</strong> transactions, categories, budgets, recurring payments and subscriptions, and any notes you add.
            </li>
            <li>
              <strong>Your settings:</strong> currency, date and number format, appearance, and a profile photo if you add one.
            </li>
            <li>
              <strong>Technical basics:</strong> sign-in cookies that keep you signed in, and the date of your last backup so the app can remind
              you.
            </li>
          </ul>
          <p className="mt-2">
            Pocket Watch never connects to your bank. It only knows what you type in. Please don&apos;t put sensitive details such as card or
            account numbers in descriptions or notes.
          </p>
        </section>

        <section>
          <h2>How it&apos;s protected</h2>
          <ul>
            <li>Everything travels over an encrypted (HTTPS) connection.</li>
            <li>
              Your records are tied to your account, and the database itself only returns them to you. Other users can&apos;t see them, and
              Colin doesn&apos;t browse anyone&apos;s finances.
            </li>
            <li>Profile photos are kept private and resized on your phone first, which removes location and camera details.</li>
            <li>A bot check from Cloudflare (Turnstile) helps stop automated sign-ups and password guessing.</li>
            <li>You&apos;re signed out automatically after 7 days without using the app.</li>
          </ul>
        </section>

        <section>
          <h2>Services Pocket Watch uses</h2>
          <ul>
            <li>
              <strong>Supabase</strong> stores the database, sign-ins and profile photos.
            </li>
            <li>
              <strong>Vercel</strong> runs the app and serves its pages.
            </li>
            <li>
              <strong>Cloudflare Turnstile</strong> runs the bot check on the sign-in and sign-up screens.
            </li>
          </ul>
          <p className="mt-2">
            These services process data only to run Pocket Watch, and may store it outside your country. Colin may see basic technical
            information such as account emails and error logs when keeping the app running.
          </p>
        </section>

        <section>
          <h2>Backups: please keep your own</h2>
          <p>
            Pocket Watch runs on a free plan that doesn&apos;t include automatic backups. If something went wrong with the database, data could
            be lost. <strong>Download a backup every month</strong> from Account Settings, then Data &amp; Backup, and keep the file somewhere
            safe. It contains your full financial history, so treat it like a bank statement. You can restore it into your account at any
            time.
          </p>
        </section>

        <section>
          <h2>Your choices</h2>
          <ul>
            <li>
              <strong>See and download your data:</strong> Account Settings, then Data &amp; Backup (spreadsheet or full backup).
            </li>
            <li>
              <strong>Correct it:</strong> edit or delete any record, your name or your settings in the app.
            </li>
            <li>
              <strong>Delete everything:</strong> Account Settings, then Delete account. Your account and all its data are removed straight
              away and can&apos;t be recovered.
            </li>
          </ul>
        </section>

        <section>
          <h2>Not financial advice</h2>
          <p>
            Pocket Watch is a tool for tracking your own money. It doesn&apos;t give financial, tax or investment advice, and it&apos;s provided
            as is, without guarantees. Check important figures against your bank statements.
          </p>
        </section>

        <section>
          <h2>Changes and questions</h2>
          <p>
            If this policy changes, the date at the top will change too. For questions, help with your account, or anything about your data,
            reach out to Colin for help.
          </p>
        </section>
      </div>
    </main>
  );
}
