"use client";

import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Input, RadioGroup, Select, type SelectOption } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/lib/i18n/config";
import {
  fieldsFromApiIssues,
  submitLead,
  validateLead,
  type LeadField,
  type LeadFormValues,
  type LeadKind,
} from "@/lib/leads/leads";

/** The strings this form needs, passed from the Server Component (dictionaries stay on the server). */
export interface LeadFormText {
  title: string;
  fields: {
    name: string;
    phone: string;
    phoneHint: string;
    area: string;
    areaPlaceholder: string;
    shopName: string;
    shopType: string;
    vehicleType: string;
    consent: string;
    website: string;
  };
  errors: Record<LeadField | "summary", string>;
  submit: string;
  submitting: string;
  successTitle: string;
  successBody: string;
  /** Message for non-field API errors (rate limit, network …). */
  apiErrors: Record<string, string>;
}

export interface LeadFormProps {
  kind: LeadKind;
  locale: Locale;
  text: LeadFormText;
  areas: readonly SelectOption[];
  shopTypes: readonly SelectOption[];
  vehicleTypes: readonly SelectOption[];
}

function readForm(form: HTMLFormElement): LeadFormValues {
  const data = new FormData(form);
  const get = (name: string) => {
    const value = data.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    name: get("name"),
    phone: get("phone"),
    area: get("area"),
    shopName: get("shopName"),
    shopType: get("shopType"),
    vehicleType: get("vehicleType"),
    consent: data.get("consent") === "on",
    website: get("website"),
  };
}

function focusField(form: HTMLFormElement, field: LeadField) {
  const element = form.elements.namedItem(field);
  if (element instanceof RadioNodeList) (element[0] as HTMLElement | undefined)?.focus();
  else if (element instanceof HTMLElement) element.focus();
}

/**
 * Shop or rider sign-up. Validates in the browser with the API's rules, then
 * shows any field problems the API reports. Works with the keyboard and screen
 * readers: errors are linked to their fields and the first one gets focus.
 */
export function LeadForm({ kind, locale, text, areas, shopTypes, vehicleTypes }: LeadFormProps) {
  const [invalid, setInvalid] = useState<LeadField[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const successRef = useRef<HTMLDivElement>(null);
  const prefix = `${kind}-lead`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    setFormError(null);

    const problems = validateLead(kind, values);
    setInvalid(problems);
    if (problems.length > 0) {
      focusField(form, problems[0]);
      return;
    }

    setStatus("sending");
    try {
      await submitLead(kind, values, locale);
      setStatus("done");
      requestAnimationFrame(() => successRef.current?.focus());
    } catch (error) {
      setStatus("idle");
      const fields = error instanceof ApiError ? fieldsFromApiIssues(error.fieldIssues()) : [];
      if (fields.length > 0) {
        setInvalid(fields);
        focusField(form, fields[0]);
        return;
      }
      const code = error instanceof ApiError ? error.code : "unknown";
      setFormError(text.apiErrors[code] ?? text.apiErrors.unknown);
    }
  }

  if (status === "done") {
    return (
      <div ref={successRef} tabIndex={-1} className="outline-none" data-testid={`${prefix}-success`}>
        <Alert tone="success" title={text.successTitle}>
          {text.successBody}
        </Alert>
      </div>
    );
  }

  const errorFor = (field: LeadField) => (invalid.includes(field) ? text.errors[field] : undefined);

  return (
    <form noValidate onSubmit={onSubmit} aria-label={text.title} className="flex flex-col gap-4">
      {(invalid.length > 0 || formError) && (
        <Alert tone="danger" title={formError ?? text.errors.summary} />
      )}

      <Input id={`${prefix}-name`} name="name" label={text.fields.name} autoComplete="name" required error={errorFor("name")} />
      {kind === "shop" && (
        <Input
          id={`${prefix}-shopName`}
          name="shopName"
          label={text.fields.shopName}
          autoComplete="organization"
          required
          error={errorFor("shopName")}
        />
      )}
      <Input
        id={`${prefix}-phone`}
        name="phone"
        type="tel"
        inputMode="tel"
        dir="ltr"
        autoComplete="tel-national"
        label={text.fields.phone}
        hint={text.fields.phoneHint}
        required
        error={errorFor("phone")}
      />
      <Select
        id={`${prefix}-area`}
        name="area"
        label={text.fields.area}
        placeholder={text.fields.areaPlaceholder}
        options={areas}
        defaultValue=""
        required
        error={errorFor("area")}
      />
      {kind === "shop" ? (
        <RadioGroup legend={text.fields.shopType} name="shopType" options={shopTypes} required error={errorFor("shopType")} />
      ) : (
        <RadioGroup
          legend={text.fields.vehicleType}
          name="vehicleType"
          options={vehicleTypes}
          required
          error={errorFor("vehicleType")}
        />
      )}

      {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor={`${prefix}-website`}>{text.fields.website}</label>
        <input id={`${prefix}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <Checkbox id={`${prefix}-consent`} name="consent" label={text.fields.consent} required error={errorFor("consent")} />

      <Button type="submit" size="lg" loading={status === "sending"} loadingLabel={text.submitting}>
        {text.submit}
      </Button>
    </form>
  );
}
