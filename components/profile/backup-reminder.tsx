import Link from "next/link";
import { ChevronRight, DatabaseBackup } from "lucide-react";
import { getBackupStatus } from "@/features/backup/reminder";
import { isDemo } from "@/lib/demo";

/** Home: a gentle monthly nudge to download a backup (there are no automatic ones). */
export async function BackupReminder() {
  if (isDemo) return null;
  const { due, lastBackupAt } = await getBackupStatus();
  if (!due) return null;
  return (
    <Link
      href="/profile/data"
      className="flex items-center gap-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-3 transition-colors hover:bg-warning/15 focus-visible:outline-2 focus-visible:outline-brand"
    >
      <DatabaseBackup className="size-5 shrink-0 text-warning" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium text-fg">Time to back up your data</span>
        <span className="block text-caption text-fg-secondary">
          {lastBackupAt ? "It's been over a month since your last backup." : "You haven't downloaded a backup yet."} It only takes a moment.
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-fg-muted" aria-hidden />
    </Link>
  );
}
