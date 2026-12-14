"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { DropdownItem, DropdownMenu, Tooltip } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";
import { applyTheme, savedTheme, systemPrefersDark, type ThemeChoice } from "@/lib/theme";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

/** Light, dark, or the device's setting; follows the device live while "system" is chosen. */
// The saved choice lives in a cookie (browser-only); listeners re-read it after a change.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function ThemeMenu({ t }: { t: Messages["shell"]["theme"] }) {
  const choice = useSyncExternalStore(subscribe, savedTheme, () => "system" as ThemeChoice);

  useEffect(() => {
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => document.documentElement.setAttribute("data-theme", systemPrefersDark() ? "dark" : "light");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [choice]);

  const Icon = ICONS[choice];
  const choose = (next: ThemeChoice) => {
    applyTheme(next);
    listeners.forEach((listener) => listener());
  };

  return (
    <DropdownMenu
      label={t.label}
      trigger={({ ref, ...props }) => (
        <Tooltip content={t.hint} side="bottom">
          <button
            ref={ref}
            type="button"
            aria-label={`${t.label}: ${t[choice]}`}
            className="inline-flex size-11 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg pointer-fine:size-10"
            {...props}
          >
            <Icon aria-hidden="true" className="size-4.5" />
          </button>
        </Tooltip>
      )}
    >
      {(["light", "dark", "system"] as const).map((value) => {
        const ItemIcon = ICONS[value];
        return (
          <DropdownItem key={value} checked={choice === value} onSelect={() => choose(value)} icon={<ItemIcon className="size-4" />}>
            {t[value]}
          </DropdownItem>
        );
      })}
    </DropdownMenu>
  );
}
