import { Wallet } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { adminGate } from "@/components/admin/adminGate";
import { CorrectButton, SettleButton } from "@/components/admin/MoneyControls";
import { MoneyTabs, Owner } from "@/components/admin/MoneyShared";
import { DataTable, EmptyState, LinkTabs, PageHeader, Skeleton, Td, Th, THead, Tr } from "@/components/ui";
import type { AccountKind, Balance } from "@/lib/admin/money";
import { getBalances } from "@/lib/admin/server";
import { formatMoney } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: `${(await getDictionary(locale)).adminMoney.tabs.balances} · ${(await getDictionary(locale)).adminMoney.title}` } : {};
}

const VIEWS = ["riders", "shops", "platform"] as const;
type View = (typeof VIEWS)[number];
const PLATFORM_KINDS = ["platform_cash", "order_clearing", "delivery_fees", "commission", "adjustments"] as const satisfies readonly AccountKind[];

/** Balances (cached, rebuilt by reconciliation): riders' cash and wallets side by side, shops' commission, Dawarly's own accounts. */
export default async function MoneyBalancesPage({ searchParams }: PageProps<"/[locale]/admin/money/balances">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.admin} title={t.adminMoney.title} description={t.adminMoney.intro} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Balances locale={locale} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Balances({ locale, t, searchParams }: { locale: Locale; t: Messages; searchParams: PageProps<"/[locale]/admin/money/balances">["searchParams"] }) {
  const { gate } = await adminGate(locale, t, "/admin/money/balances");
  if (gate) return gate;
  const raw = (await searchParams).view;
  const view: View = VIEWS.find((v) => v === (Array.isArray(raw) ? raw[0] : raw)) ?? "riders";
  const m = t.adminMoney;
  const b = m.balances;
  const text = { money: m, ops: t.adminOps, errors: t.errors, close: t.common.close };
  const money = (p: number) => formatMoney(p, locale);

  let body;
  if (view === "riders") {
    const [cash, wallets] = await Promise.all([getBalances("rider_cash"), getBalances("rider_wallet")]);
    // One row per rider: cash held (rider_cash, positive) and owed to the rider (-rider_wallet).
    const riders = new Map<string, { name: string | null; phone: string | null; cash: number; owed: number }>();
    for (const row of [...cash.items, ...wallets.items]) {
      if (!row.ownerId) continue;
      const entry = riders.get(row.ownerId) ?? { name: row.ownerName, phone: row.ownerPhone, cash: 0, owed: 0 };
      if (row.kind === "rider_cash") entry.cash = row.balancePiastres;
      else entry.owed = 0 - row.balancePiastres; // never -0 ("-EGP 0")
      riders.set(row.ownerId, entry);
    }
    const rows = [...riders.entries()];
    const actions = (id: string, r: { name: string | null; phone: string | null; cash: number; owed: number }) => {
      const name = r.name ?? r.phone ?? m.noName;
      return (
        <div className="flex flex-wrap gap-2">
          <SettleButton kind="rider" ownerId={id} name={name} cashHeldPiastres={r.cash} owedPiastres={r.owed} text={text} />
          <CorrectButton accounts={["rider_cash", "rider_wallet"]} ownerId={id} name={name} text={text} />
        </div>
      );
    };
    body =
      rows.length === 0 ? (
        <EmptyState icon={<Wallet className="size-5" />} title={b.empty} />
      ) : (
        <DataTable
          caption={b.tabs.riders}
          mobile={
            <ul className="flex flex-col gap-3">
              {rows.map(([id, r]) => (
                <li key={id} data-testid="rider-balance" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
                  <Owner name={r.name} phone={r.phone} t={m} />
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-fg-muted">{b.columns.cashHeld}</dt>
                      <dd className="font-semibold tabular-nums">{money(r.cash)}</dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">{b.columns.owed}</dt>
                      <dd className="font-semibold tabular-nums">{money(r.owed)}</dd>
                    </div>
                  </dl>
                  {actions(id, r)}
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{b.columns.owner}</Th>
              <Th className="text-end">{b.columns.cashHeld}</Th>
              <Th className="text-end">{b.columns.owed}</Th>
              <Th>{b.columns.actions}</Th>
            </tr>
          </THead>
          <tbody>
            {rows.map(([id, r]) => (
              <Tr key={id} data-testid="rider-balance">
                <Td>
                  <Owner name={r.name} phone={r.phone} t={m} />
                </Td>
                <Td className="text-end font-semibold tabular-nums">{money(r.cash)}</Td>
                <Td className="text-end font-semibold tabular-nums">{money(r.owed)}</Td>
                <Td>{actions(id, r)}</Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      );
  } else {
    const items: Balance[] =
      view === "shops" ? (await getBalances("shop_balance")).items : (await Promise.all(PLATFORM_KINDS.map((k) => getBalances(k)))).flatMap((page) => page.items);
    const who = (row: Balance) => (view === "shops" ? <Owner name={row.ownerName} phone={row.ownerPhone} t={m} /> : <span className="font-medium">{m.kinds[row.kind]}</span>);
    const actions = (row: Balance) => {
      const name = view === "shops" ? (row.ownerName ?? row.ownerPhone ?? m.noName) : m.kinds[row.kind];
      return (
        <div className="flex flex-wrap gap-2">
          {view === "shops" && row.ownerId && <SettleButton kind="shop" ownerId={row.ownerId} name={name} owedPiastres={row.balancePiastres} text={text} />}
          {row.kind !== "adjustments" && <CorrectButton accounts={[row.kind]} ownerId={row.ownerId ?? undefined} name={name} text={text} />}
        </div>
      );
    };
    body =
      items.length === 0 ? (
        <EmptyState icon={<Wallet className="size-5" />} title={b.empty} />
      ) : (
        <DataTable
          caption={b.tabs[view]}
          mobile={
            <ul className="flex flex-col gap-3">
              {items.map((row) => (
                <li key={row.accountId} data-testid="balance" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
                  {who(row)}
                  <span className="font-semibold tabular-nums">{money(row.balancePiastres)}</span>
                  {actions(row)}
                </li>
              ))}
            </ul>
          }
        >
          <THead>
            <tr>
              <Th>{view === "shops" ? b.columns.owner : b.columns.account}</Th>
              <Th className="text-end">{view === "shops" ? b.columns.owes : b.columns.balance}</Th>
              <Th>{b.columns.actions}</Th>
            </tr>
          </THead>
          <tbody>
            {items.map((row) => (
              <Tr key={row.accountId} data-testid="balance">
                <Td>{who(row)}</Td>
                <Td className="text-end font-semibold tabular-nums">{money(row.balancePiastres)}</Td>
                <Td>{actions(row)}</Td>
              </Tr>
            ))}
          </tbody>
        </DataTable>
      );
  }

  return (
    <div className="flex flex-col gap-4">
      <MoneyTabs active="balances" t={m} />
      <LinkTabs label={m.tabs.balances} tabs={VIEWS.map((v) => ({ href: `/admin/money/balances?view=${v}`, label: b.tabs[v], active: v === view }))} />
      <p className="max-w-[70ch] text-sm text-fg-muted">{b.hints[view]}</p>
      {body}
    </div>
  );
}
