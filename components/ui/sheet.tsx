"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Drawer / dialog surface (style guide §7.9, component spec §8.4):
 * a bottom sheet on mobile, a centred dialog from md upward.
 * Radix handles focus trapping, Escape, scroll lock and focus return.
 */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export function SheetContent({
  title,
  description,
  children,
  className,
  size = "md",
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  size?: "sm" | "md";
}) {
  const { contentRef, closeRef, handlers: dragHandlers } = useSwipeToClose();
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          "fixed inset-0 z-50 bg-overlay/70 backdrop-blur-[2px]",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
        )}
      />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col border border-border bg-background-elevated text-fg shadow-float outline-none",
          "duration-(--duration-modal) ease-(--ease-out)",
          // Mobile: bottom sheet
          "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-2xl pb-safe",
          "data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom",
          // Desktop: centred dialog
          "md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[85dvh] md:w-full md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:pb-0",
          "md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=open]:zoom-in-95 md:data-[state=closed]:slide-out-to-bottom-0 md:data-[state=closed]:zoom-out-95",
          size === "sm" ? "md:max-w-sm" : "md:max-w-lg",
          className,
        )}
        // Focus the sheet itself on open (screen readers land inside it) instead
        // of the first control — never an input, so no keyboard pops up on
        // phones. A field focused on purpose (desktop) keeps its focus.
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          const content = event.currentTarget as HTMLElement | null;
          if (content && !content.contains(document.activeElement)) content.focus({ preventScroll: true });
        }}
        {...props}
        ref={contentRef}
      >
        {/* Grab zone: the handle and header follow a finger dragged down
            (phones only); a long pull or a quick flick closes the sheet. */}
        <div {...dragHandlers} className="shrink-0 touch-none select-none md:touch-auto md:select-auto">
          <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border-strong md:hidden" />
          <header className="flex items-start justify-between gap-3 px-4 pt-3 pb-2 md:px-6 md:pt-5">
          <div className="min-w-0">
            <DialogPrimitive.Title className="text-h3 font-semibold">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1 text-caption text-fg-muted">{description}</DialogPrimitive.Description>
            ) : (
              <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            ref={closeRef}
            className="-mr-1 inline-flex size-10 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-brand"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden />
          </DialogPrimitive.Close>
          </header>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 md:px-6 md:pb-6">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** Distance (px) or flick speed (px/ms) past which a downward drag closes the sheet. */
const CLOSE_DISTANCE = 110;
const CLOSE_VELOCITY = 0.6;

/**
 * Swipe-down-to-close for the mobile bottom sheet. Moves the sheet with the
 * finger via an inline transform (no re-renders); on release it either
 * springs back or presses the sheet's own Close button, so Radix runs its
 * normal close (exit animation, focus return, onOpenChange).
 */
function useSwipeToClose() {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const start = React.useRef<{ y: number; t: number; id: number } | null>(null);
  const last = React.useRef<{ y: number; t: number }>({ y: 0, t: 0 });

  const setOffset = (dy: number, animate: boolean) => {
    const el = contentRef.current;
    if (!el) return;
    el.style.transition = animate ? "transform 200ms var(--ease-out, ease-out)" : "none";
    el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
  };

  const handlers = {
    onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (e.button !== 0 || !window.matchMedia("(max-width: 767px)").matches) return;
      if ((e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
      start.current = { y: e.clientY, t: e.timeStamp, id: e.pointerId };
      last.current = { y: e.clientY, t: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
      if (!start.current || e.pointerId !== start.current.id) return;
      last.current = { y: e.clientY, t: e.timeStamp };
      setOffset(Math.max(0, e.clientY - start.current.y), false);
    },
    onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
      const s = start.current;
      if (!s || e.pointerId !== s.id) return;
      start.current = null;
      const dy = Math.max(0, e.clientY - s.y);
      const velocity = dy / Math.max(e.timeStamp - s.t, 1);
      if (dy > CLOSE_DISTANCE || (dy > 24 && velocity > CLOSE_VELOCITY)) {
        // Keep the current offset; the exit animation continues from here.
        closeRef.current?.click();
      } else {
        setOffset(0, true);
      }
    },
    onPointerCancel() {
      start.current = null;
      setOffset(0, true);
    },
  };

  return { contentRef, closeRef, handlers };
}
