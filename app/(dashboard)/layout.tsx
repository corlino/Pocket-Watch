import { Suspense } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { BottomNavigation } from "@/components/layout/bottom-navigation";
import { AppHeader, AppHeaderSkeleton } from "@/components/layout/app-header";
import { ComposerProvider } from "@/components/transactions/composer-context";
import { TransactionComposerHost } from "@/components/transactions/transaction-composer-host";
import { isDemo } from "@/lib/demo";

/**
 * Authenticated app shell. Auth is enforced per data read (lib/auth/dal.ts)
 * and by RLS; the shell itself holds no financial data so it can stream first.
 */
export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <ComposerProvider>
      <ScrollToTop />
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Pinned top bar: full width of the content column, extends under
              the iPhone status bar so content never shows through. The extra
              1.25rem keeps its text clear of Safari's frosted top edge. */}
          <header className="sticky top-0 z-30 border-b border-border bg-surface pt-[calc(env(safe-area-inset-top)+1.25rem)] shadow-card">
            {isDemo && (
              <p className="border-b border-border bg-brand/12 px-4 py-1 text-center text-caption font-medium text-fg-secondary">
                Demo with sample data. Changes reset every night.
              </p>
            )}
            <div className="mx-auto w-full max-w-content px-4 py-1.5 md:px-8 md:py-2">
              <Suspense fallback={<AppHeaderSkeleton />}>
                <AppHeader />
              </Suspense>
            </div>
          </header>
          <div className="mx-auto w-full max-w-content flex-1 px-4 pb-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom)+24px)] md:px-8 md:pb-10">
            <main id="main" className="pt-4 md:pt-6">
              {children}
            </main>
          </div>
        </div>
      </div>
      <BottomNavigation />
      <Suspense fallback={null}>
        <TransactionComposerHost />
      </Suspense>
    </ComposerProvider>
  );
}
