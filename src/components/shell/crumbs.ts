"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Crumb } from "@/components/ui/PageHeader";

// The current page's own trail (detail pages), shown in the shell's header row
// like nShare's breadcrumbs. Pages register it through PageHeader.

let current: Crumb[] | null = null;
const listeners = new Set<() => void>();

function set(next: Crumb[] | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePageCrumbs(): Crumb[] | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** Renders nothing: tells the shell this page's trail while it is shown. */
export function RegisterCrumbs({ items }: { items: Crumb[] }) {
  const key = JSON.stringify(items);
  useEffect(() => {
    set(JSON.parse(key) as Crumb[]);
    return () => set(null);
  }, [key]);
  return null;
}
