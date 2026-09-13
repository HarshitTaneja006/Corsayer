"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface SectionCollapsibleProps {
  /** Unique key for localStorage persistence (`corsayer-section-{id}`). */
  id: string;
  /** Icon rendered inside a gold circle in the header. */
  icon: React.ReactNode;
  /** Section title (bold). */
  title: string;
  /** Optional small description shown under the title. */
  description?: string;
  /** Whether the section is open by default (before localStorage is read). */
  defaultOpen?: boolean;
  /** Optional trailing element on the header row (e.g. "Reset" button). */
  headerAction?: React.ReactNode;
  /**
   * When true, forces the section open regardless of the user's stored
   * preference (used by Settings search: when a query is active, all
   * visible sections auto-expand). The user's stored preference is
   * preserved when forceOpen becomes false again.
   */
  forceOpen?: boolean;
  /**
   * When false, the section is hidden entirely (used by Settings search
   * to filter out sections that don't match the query).
   */
  visible?: boolean;
  /** Section body. */
  children: React.ReactNode;
}

const STORAGE_PREFIX = "corsayer-section-";

/**
 * Reusable collapsible section used throughout the Settings view.
 *
 * - Header row: gold-circle icon + title + optional description + trailing
 *   headerAction + chevron toggle.
 * - Smooth expand/collapse via framer-motion (AnimatePresence + height auto).
 * - Per-section open/closed state persisted in localStorage so the user's
 *   collapse preferences survive reloads.
 * - Gold accent left-border (`border-l-2 border-l-primary/60 pl-4`) when open.
 * - Header has a subtle hover (`hover:bg-white/5 rounded-lg`).
 *
 * The component is uncontrolled: it reads the initial open state from
 * localStorage (falling back to `defaultOpen`) and manages the open/closed
 * state internally.
 */
export function SectionCollapsible({
  id,
  icon,
  title,
  description,
  defaultOpen = false,
  headerAction,
  forceOpen = false,
  visible = true,
  children,
}: SectionCollapsibleProps) {
  const storageKey = `${STORAGE_PREFIX}${id}`;

  // Initialize open state from localStorage if available; otherwise defaultOpen.
  // SSR-safe: starts with defaultOpen, then syncs in an effect.
  const [open, setOpen] = React.useState<boolean>(defaultOpen);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored === "true") setOpen(true);
      else if (stored === "false") setOpen(false);
      // If no stored value, leave defaultOpen as-is.
    } catch {
      /* localStorage may throw in private mode — ignore */
    }
  }, [storageKey]);

  const toggle = React.useCallback(() => {
    // When forceOpen is active (e.g. search is filtering), toggling would be
    // confusing — disable it so the user can still see all matching sections.
    if (forceOpen) return;
    setOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(storageKey, next ? "true" : "false");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [storageKey, forceOpen]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
  };

  if (!visible) return null;

  // Effective open state: forced open takes precedence over the user's stored state.
  const effectiveOpen = forceOpen || open;

  return (
    <div
      className={cn(
        "mt-8 overflow-hidden rounded-2xl border bg-card/40 transition-colors first:mt-0",
        // Always border-l-2 to avoid layout shift when toggling open/closed;
        // color shifts from transparent → primary/60 when open.
        "border-l-2 border-t border-r border-b",
        effectiveOpen
          ? "border-l-primary/60 border-t-border/60 border-r-border/60 border-b-border/60 pl-4 sm:pl-5"
          : "border-l-transparent border-t-border/60 border-r-border/60 border-b-border/60 hover:border-border/80"
      )}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={effectiveOpen}
        aria-controls={`section-content-${id}`}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className={cn(
          "group flex cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-3 transition-colors hover:bg-white/5 sm:px-4",
          forceOpen && "cursor-default"
        )}
      >
        {/* Icon in a gold circle */}
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full ring-1 transition-all",
            effectiveOpen
              ? "bg-primary/15 text-primary ring-primary/40"
              : "bg-muted/60 text-muted-foreground ring-border/60 group-hover:bg-primary/10 group-hover:text-primary"
          )}
        >
          {icon}
        </span>

        {/* Title + description */}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-left text-base font-bold text-foreground sm:text-lg">
            {title}
          </h2>
          {description && (
            <p className="truncate text-left text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        {/* Optional trailing action (rendered BEFORE the chevron so the
            chevron is always at the right edge). Stop propagation so
            clicking the action doesn't toggle the section. */}
        {headerAction && (
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="shrink-0"
          >
            {headerAction}
          </div>
        )}

        {/* Chevron toggle */}
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-all",
            effectiveOpen && "rotate-180 text-primary"
          )}
          aria-hidden
        >
          <ChevronDown className="size-4" />
        </span>
      </div>

      {/* Animated content area */}
      <div id={`section-content-${id}`} className="px-3 sm:px-4">
        <AnimatePresence initial={false}>
          {mounted && effectiveOpen && (
            <motion.div
              key="content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              {/* Inner padding so the animation looks clean */}
              <div className="pb-5 pt-1">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default SectionCollapsible;
