"use client";

import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { AdminRole, NavShop } from "./nav";
import { SidebarNav } from "./Sidebar";

/** Phones: the same navigation in a drawer from the reading start; choosing a page closes it. */
export function MobileNav({ t, closeLabel, shops, signedIn, adminRole = null, language }: { t: Messages["shell"]; closeLabel: string; shops: NavShop[]; signedIn: boolean; adminRole?: AdminRole | null; language?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.openMenu}
        aria-expanded={open}
        className="inline-flex size-11 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg md:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.menuTitle} closeLabel={closeLabel} variant="drawer">
        <SidebarNav t={t} shops={shops} signedIn={signedIn} adminRole={adminRole} onNavigate={() => setOpen(false)} />
        {language && <div className="mt-6 border-t border-border pt-4">{language}</div>}
      </Dialog>
    </>
  );
}
