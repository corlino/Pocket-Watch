import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isDemo } from "@/lib/demo";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { ChangePasswordForm } from "./change-password-form";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Security" };

export default function SecurityPage() {
  if (isDemo) redirect("/profile");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <BackLink href="/profile" label="Profile" />
      <PageHeader title="Security" subtitle="Change the password you use to open Pocket Watch." />
      <Card>
        <Suspense fallback={<div className="h-80" aria-hidden />}>
          <ChangePasswordWithEmail />
        </Suspense>
      </Card>
      <Card variant="flat" className="text-caption text-fg-secondary">
        <p className="font-medium text-fg">Forgot your password?</p>
        <p className="mt-1">There&apos;s no email reset yet. If you&apos;re locked out, reach out to Colin for help.</p>
      </Card>
    </div>
  );
}

async function ChangePasswordWithEmail() {
  const { email } = await requireUser();
  return <ChangePasswordForm email={email} />;
}
