"use client";

import { ShoppingBag, Store, UserRound, Wrench, type LucideIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { listDemoAccounts, signInAsDemo, type DemoAccount } from "@/lib/auth/api";
import { safeNextPath } from "@/lib/auth/next-path";
import type { Messages } from "@/lib/i18n/messages/ar";

const ICONS: Record<DemoAccount, LucideIcon> = {
  buyer: UserRound,
  mechanic: Wrench,
  shop_owner: Store,
  shop_staff: ShoppingBag,
};

/** Shop accounts open their dashboard unless the visitor was sent here from a page. */
const SHOP_ACCOUNTS: ReadonlySet<DemoAccount> = new Set(["shop_owner", "shop_staff"]);

/**
 * One-click demo accounts under the sign-in form (test deployments only:
 * DEMO_ACCOUNTS_ENABLED on the API). Asks the API which exist and renders
 * nothing when the route is absent, so a real deployment shows no trace.
 */
export function DemoAccounts({ text, errors }: { text: Messages["auth"]["demo"]; errors: Record<string, string> }) {
  const router = useRouter();
  const rawNext = useSearchParams().get("next");
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [busy, setBusy] = useState<DemoAccount | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    listDemoAccounts()
      .then((found) => live && setAccounts(found))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  if (accounts.length === 0) return null;

  async function use(account: DemoAccount) {
    setBusy(account);
    setError(null);
    try {
      await signInAsDemo(account);
      router.replace(rawNext ? safeNextPath(rawNext) : SHOP_ACCOUNTS.has(account) ? "/shop" : safeNextPath(null));
      router.refresh();
    } catch (failure) {
      setBusy(null);
      setError((failure instanceof ApiError && errors[failure.code]) || errors.unknown);
    }
  }

  return (
    <section aria-labelledby="demo-title" data-testid="demo-accounts" className="flex flex-col gap-4 rounded-lg border border-dashed border-border-strong p-5">
      <div className="flex flex-col gap-1">
        <h2 id="demo-title" className="text-base font-bold">
          {text.title}
        </h2>
        <p className="text-sm text-fg-muted">{text.intro}</p>
      </div>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {accounts.map((account) => {
          const Icon = ICONS[account];
          const words = text.accounts[account];
          const working = busy === account;
          return (
            <li key={account}>
              <button
                type="button"
                onClick={() => use(account)}
                disabled={busy !== null}
                aria-busy={working}
                className="flex min-h-14 w-full items-center gap-3 rounded-md border border-border bg-surface px-3 py-2.5 text-start transition-colors hover:border-brand hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-ink">
                  {working ? <span className="size-4 animate-spin rounded-full border-2 border-current border-e-transparent" /> : <Icon className="size-5" strokeWidth={1.75} />}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold">{words.name}</span>
                  <span className="text-xs text-fg-muted">{working ? text.signingIn : words.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {error ? (
        <p role="alert" className="text-sm text-danger-ink">
          {error}
        </p>
      ) : null}
    </section>
  );
}
