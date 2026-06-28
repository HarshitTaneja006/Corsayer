"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import { SHORTCUTS_LIST } from "@/hooks/use-keyboard-shortcuts";

interface ShortcutsHelpProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsHelp({ open, onClose }: ShortcutsHelpProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Keyboard className="h-5 w-5 text-primary" /> Keyboard Shortcuts
              </h2>
              <button
                onClick={onClose}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-5">
              <div className="grid gap-2.5">
                {SHORTCUTS_LIST.map((s) => (
                  <div key={s.keys} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">{s.desc}</span>
                    <kbd className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted px-2 py-1 font-mono text-xs font-semibold text-foreground">
                      {s.keys.split(" ").map((k, i) => (
                        <span key={i} className="flex items-center gap-1">
                          {i > 0 && <span className="text-muted-foreground">+</span>}
                          <span>{k}</span>
                        </span>
                      ))}
                    </kbd>
                  </div>
                ))}
              </div>
              <p className="mt-5 border-t border-border/60 pt-4 text-xs text-muted-foreground">
                Press <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px]">?</kbd> anytime to toggle this panel.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
