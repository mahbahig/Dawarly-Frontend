"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useId, useSyncExternalStore } from "react";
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

/** Follows the device's light or dark setting live while "system" is chosen. Renders nothing. */
export function FollowSystemTheme() {
  const choice = useSyncExternalStore(subscribe, savedTheme, () => "system" as ThemeChoice);
  useEffect(() => {
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => document.documentElement.setAttribute("data-theme", systemPrefersDark() ? "dark" : "light");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [choice]);
  return null;
}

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

/**
 * The same choice as three buttons (profile page); shares the menu's saved value.
 * `compact`: nShare's segmented switch. `inMenu`: that switch inside a role="menu"
 * (the account menu), where only menu items may sit, so it becomes a labelled
 * group of menuitemradio items the menu's arrow keys reach.
 */
export function ThemePicker({ t, legend, compact = false, inMenu = false }: { t: Messages["shell"]["theme"]; legend: string; compact?: boolean; inMenu?: boolean }) {
  const choice = useSyncExternalStore(subscribe, savedTheme, () => "system" as ThemeChoice);
  const legendId = useId();
  if (compact || inMenu) {
    const Group = inMenu ? "div" : "fieldset";
    return (
      <Group className="flex flex-col gap-2" {...(inMenu ? { role: "group", "aria-labelledby": legendId } : {})}>
        {inMenu ? (
          <span id={legendId} className="mb-2 text-sm font-semibold text-fg">
            {legend}
          </span>
        ) : (
          <legend className="mb-2 text-sm font-semibold text-fg">{legend}</legend>
        )}
        <div className="grid grid-cols-3 gap-1 rounded-md bg-surface-muted p-1">
          {(["light", "dark", "system"] as const).map((value) => {
            const Icon = ICONS[value];
            const selected = choice === value;
            return (
              <button
                key={value}
                type="button"
                {...(inMenu ? { role: "menuitemradio", "aria-checked": selected, tabIndex: -1 } : { "aria-pressed": selected })}
                onClick={() => {
                  applyTheme(value);
                  listeners.forEach((listener) => listener());
                }}
                className={
                  "inline-flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-sm px-2 text-sm font-medium whitespace-nowrap transition-colors " +
                  (selected ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg")
                }
              >
                <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">{t[value]}</span>
              </button>
            );
          })}
        </div>
      </Group>
    );
  }
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-fg">{legend}</legend>
      <div className="grid grid-cols-3 gap-2">
        {(["light", "dark", "system"] as const).map((value) => {
          const Icon = ICONS[value];
          const selected = choice === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                applyTheme(value);
                listeners.forEach((listener) => listener());
              }}
              className={
                "flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-lg border text-sm font-medium transition-colors " +
                (selected ? "border-brand bg-brand-soft text-brand-ink" : "border-border text-fg-muted hover:border-border-strong hover:text-fg")
              }
            >
              <Icon aria-hidden="true" className="size-5" />
              {t[value]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
