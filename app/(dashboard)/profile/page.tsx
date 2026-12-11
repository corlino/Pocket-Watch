import type { Metadata } from "next";
import { Suspense } from "react";
import { DatabaseBackup, FileLock2, Globe, LogOut, Palette, Repeat, ShieldCheck, Shapes, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ProfileMenuItem, ProfileSection } from "@/components/profile/profile-menu-item";
import { AvatarUploader } from "@/components/profile/avatar-uploader";
import { UserAvatar } from "@/components/shared/user-avatar";
import { isDemo } from "@/lib/demo";
import { logout } from "@/features/auth/actions";
import { getProfile } from "@/features/transactions/queries";
import { requireUser } from "@/lib/auth/dal";
import { InstallGuideMenuItem } from "@/components/install/install-guide";

export const metadata: Metadata = { title: "Profile" };

/** Profile & settings (style guide §9.4, component spec §7.6). */
export default function ProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Account Settings" className="md:hidden" />
      <Suspense fallback={<div className="h-36" />}>
        <ProfileHeader />
      </Suspense>

      <ProfileSection title="Account">
        {/* The demo account's password can't be changed, so hide the screen. */}
        {!isDemo && <ProfileMenuItem href="/profile/security" icon={ShieldCheck} title="Security" description="Change your password" />}
        <ProfileMenuItem href="/profile/edit" icon={UserRound} title="Edit Profile" description="Change your display name" />
      </ProfileSection>

      <ProfileSection title="Money">
        <ProfileMenuItem href="/profile/categories" icon={Shapes} title="Categories" description="Create, edit, archive and restore categories" />
        <ProfileMenuItem href="/profile/recurring" icon={Repeat} title="Recurring" description="View, edit or stop repeating transactions" />
        <ProfileMenuItem href="/profile/data" icon={DatabaseBackup} title="Data & Backup" description="Export, back up and restore your data" />
      </ProfileSection>

      <ProfileSection title="Preferences">
        <ProfileMenuItem href="/profile/appearance" icon={Palette} title="Appearance" description="Dark, light, colour themes or follow your phone" />
        <ProfileMenuItem href="/profile/regional" icon={Globe} title="Regional" description="Currency, date and number format" />
      </ProfileSection>

      <ProfileSection title="App">
        <InstallGuideMenuItem />
        <ProfileMenuItem href="/privacy" icon={FileLock2} title="Privacy Policy" description="What Pocket Watch stores and how it's protected" />
      </ProfileSection>

      <form action={logout}>
        <Button type="submit" variant="destructive-solid" size="lg" block>
          <LogOut aria-hidden />
          Sign Out
        </Button>
      </form>

      {!isDemo && (
        <Link
          href="/profile/delete-account"
          className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-body font-medium text-expense hover:underline focus-visible:outline-2 focus-visible:outline-brand"
        >
          <Trash2 className="size-4" aria-hidden />
          Delete account
        </Link>
      )}
    </div>
  );
}

async function ProfileHeader() {
  const [{ displayName, avatarUrl }, { email }] = await Promise.all([getProfile(), requireUser()]);
  return (
    <div className="flex flex-col items-center gap-2 py-2 text-center">
      {isDemo ? (
        <UserAvatar name={displayName} src={avatarUrl} className="size-22 text-h1" />
      ) : (
        <AvatarUploader name={displayName} src={avatarUrl} />
      )}
      <div>
        <p className="text-h3 font-semibold text-fg">{displayName}</p>
        <p className="text-caption text-fg-muted">{isDemo ? "Demo account" : email}</p>
      </div>
    </div>
  );
}
