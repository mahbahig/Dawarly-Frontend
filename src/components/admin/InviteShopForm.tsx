"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Copy, Store } from "lucide-react";
import { Alert, Button, Card, Input, RadioGroup, Select, useToast } from "@/components/ui";
import { createAccessLink } from "@/lib/admin/api";
import { inviteShop, type AdminShopDetail, type InviteShopRequest } from "@/lib/admin/ops";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS } from "@/lib/leads/areas";
import { normalizeEgyptianMobile } from "@/lib/phone";

type Field = "ownerPhone" | "name" | "phone" | "branchName" | "area" | "addressLine" | "branchPhone";
const TYPES = ["parts_shop", "repair_shop", "both"] as const;

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/** API validation paths → the inputs they belong to. */
const PATHS: Record<string, Field> = { ownerPhone: "ownerPhone", name: "name", phone: "phone", "branch.name": "branchName", "branch.area": "area", "branch.addressLine": "addressLine", "branch.phone": "branchPhone" };

/**
 * B22: the only way a shop is created. An operations admin enters the owner's
 * number, the shop and its first branch; the shop starts pending verification.
 * Super admins can then make a one-time sign-in link for the owner (test
 * deployments without SMS).
 */
export function InviteShopForm({ locale, t, canMakeLinks }: { locale: Locale; t: Messages; canMakeLinks: boolean }) {
  const s = t.adminOps.shops.invite;
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [created, setCreated] = useState<{ shop: AdminShopDetail; ownerPhone: string } | null>(null);
  const [link, setLink] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const ownerPhone = normalizeEgyptianMobile(text(data, "ownerPhone"));
    const type = TYPES.find((x) => x === data.get("type")) ?? "parts_shop";
    const body: InviteShopRequest = {
      ownerPhone: ownerPhone ?? "",
      type,
      name: text(data, "name"),
      phone: text(data, "phone") || null,
      branch: { name: text(data, "branchName"), area: text(data, "area"), addressLine: text(data, "addressLine"), phone: text(data, "branchPhone") || null },
    };
    const found: Partial<Record<Field, string>> = {};
    if (!ownerPhone) found.ownerPhone = s.errors.ownerPhone;
    if (body.name.length < 2) found.name = s.errors.name;
    if (body.branch.name.length < 2) found.branchName = s.errors.branchName;
    if (!ALEXANDRIA_AREAS.some((a) => a.value === body.branch.area)) found.area = s.errors.area;
    if (body.branch.addressLine.length < 2) found.addressLine = s.errors.addressLine;
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setBanner(s.errors.summary);
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      const shop = await inviteShop(body);
      setCreated({ shop, ownerPhone: body.ownerPhone });
      setLink(null);
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "VALIDATION_FAILED") {
        const fromApi: Partial<Record<Field, string>> = {};
        for (const path of Object.keys(cause.fieldIssues())) {
          const field = PATHS[path];
          if (field) fromApi[field] = field === "phone" || field === "branchPhone" ? s.errors.phone : (s.errors[field as keyof typeof s.errors] ?? s.errors.summary);
        }
        setErrors(fromApi);
        setBanner(s.errors.summary);
      } else {
        setBanner((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
      }
    } finally {
      setBusy(false);
    }
  }

  async function makeLink() {
    if (!created || busy) return;
    setBusy(true);
    try {
      const made = await createAccessLink(created.ownerPhone);
      setLink(`${window.location.origin}/login#access=${made.token}`);
    } catch (cause) {
      setBanner(cause instanceof ApiError && cause.status === 404 ? t.errors.ACCESS_LINKS_OFF : (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <Card className="flex flex-col gap-4" data-testid="shop-invited">
        <Alert tone="success" title={fillTemplate(s.done, { name: created.shop.name })}>
          {fillTemplate(s.doneBody, { phone: created.ownerPhone })}
        </Alert>
        {banner && <Alert tone="danger" title={banner} />}
        {canMakeLinks && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-fg-muted">{s.linkHint}</p>
            {link ? (
              <div className="flex flex-wrap items-center gap-2">
                <code dir="ltr" className="max-w-full truncate rounded-md bg-surface-muted px-2 py-1 text-sm">
                  {link}
                </code>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void navigator.clipboard.writeText(link).then(() => toast({ tone: "success", title: s.copied }))}
                >
                  <Copy aria-hidden="true" className="size-4" />
                  {s.copy}
                </Button>
              </div>
            ) : (
              <Button variant="secondary" className="self-start" loading={busy} onClick={() => void makeLink()}>
                {s.makeLink}
              </Button>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/shops/${created.shop.id}`} className="btn-primary inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover">
            {s.openShop}
          </Link>
          <Button
            variant="ghost"
            onClick={() => {
              setCreated(null);
              setLink(null);
              setBanner(null);
            }}
          >
            {s.another}
          </Button>
        </div>
      </Card>
    );
  }

  const areaOptions = ALEXANDRIA_AREAS.map((a) => ({ value: a.value, label: locale === "ar" ? a.ar : a.value }));
  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate aria-label={s.title} className="flex max-w-2xl flex-col gap-6">
      {banner && <Alert tone="danger" title={banner} />}
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{s.ownerTitle}</h2>
        <Input name="ownerPhone" label={s.ownerPhone} hint={s.ownerHint} type="tel" inputMode="tel" dir="ltr" required error={errors.ownerPhone} />
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Store aria-hidden="true" className="size-5 text-brand-ink" />
          {s.shopTitle}
        </h2>
        <Input name="name" label={s.name} maxLength={120} required error={errors.name} />
        <RadioGroup name="type" legend={s.type} options={TYPES.map((value) => ({ value, label: s.types[value] }))} defaultValue="parts_shop" />
        <Input name="phone" label={s.phone} type="tel" inputMode="tel" dir="ltr" maxLength={32} error={errors.phone} />
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{s.branchTitle}</h2>
        <Input name="branchName" label={s.branchName} hint={s.branchNameHint} maxLength={120} required error={errors.branchName} />
        <Select name="area" label={s.area} placeholder={s.areaPlaceholder} options={areaOptions} defaultValue="" required error={errors.area} />
        <Input name="addressLine" label={s.addressLine} hint={s.addressHint} maxLength={255} required error={errors.addressLine} />
        <Input name="branchPhone" label={s.branchPhone} type="tel" inputMode="tel" dir="ltr" maxLength={32} error={errors.branchPhone} />
      </Card>
      <Button type="submit" size="lg" className="self-start" loading={busy} loadingLabel={s.submitting}>
        {s.submit}
      </Button>
    </form>
  );
}
