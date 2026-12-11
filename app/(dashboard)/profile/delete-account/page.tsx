import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isDemo } from "@/lib/demo";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { DeleteAccountForm } from "./delete-account-form";

export const metadata: Metadata = { title: "Delete account" };

export default function DeleteAccountPage() {
  if (isDemo) redirect("/profile");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <BackLink href="/profile" label="Profile" />
      <PageHeader title="Delete account" subtitle="Permanently remove your account and everything in it." />
      <Card variant="flat" className="text-body text-fg-secondary">
        <p className="font-medium text-fg">This can&apos;t be undone.</p>
        <p className="mt-1">
          Your transactions, budgets, recurring payments, categories, settings and profile photo will be deleted straight away. Nobody can
          recover them afterwards.
        </p>
        <p className="mt-2">
          Want a copy first?{" "}
          <Link href="/profile/data" className="font-medium text-fg underline underline-offset-2 hover:text-brand">
            Download a backup
          </Link>{" "}
          before you continue.
        </p>
      </Card>
      <Card>
        <DeleteAccountForm />
      </Card>
    </div>
  );
}
