"use client";

import { Bike, CarFront } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Alert, Button, Input, Spinner } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { fillTemplate } from "@/lib/format";
import { listGenerations, listMakes, listModels } from "@/lib/vehicles/api";
import { filterByName, nameIn, yearsOf } from "@/lib/vehicles/names";
import { VEHICLE_TYPES, type Generation, type Make, type Model, type Variant, type VehicleType } from "@/lib/vehicles/schemas";

export type PickerText = Messages["picker"];

export interface VehicleChoice {
  vehicleType: VehicleType;
  make: Make;
  model: Model;
  generation: Generation;
  year: number;
  variant: Variant | null;
}

type Step = "type" | "make" | "model" | "generation" | "year" | "variant" | "review";
const STEPS: Step[] = ["type", "make", "model", "generation", "year", "variant", "review"];

interface Picked {
  vehicleType?: VehicleType;
  make?: Make;
  model?: Model;
  generation?: Generation;
  year?: number;
  variant?: Variant | null;
}

/** Loads a list for the current step; null while loading. */
function useList<T>(load: ((signal: AbortSignal) => Promise<T[]>) | null, key: string) {
  const [state, setState] = useState<{ key: string; items: T[] | null; failed: boolean }>({ key: "", items: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    load(controller.signal)
      .then((items) => setState({ key, items, failed: false }))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setState({ key, items: null, failed: true });
      });
    return () => controller.abort();
    // `load` changes identity every render; `key` says when to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  const current = state.key === key ? state : { items: null, failed: false };
  return { items: current.items, failed: current.failed, retry: () => setAttempt((n) => n + 1) };
}

/**
 * Type → make → model → generation → year → engine, with search inside each
 * list. Needs no sign-in (the tree is public); the caller decides what a
 * finished choice does. Keyboard: every option is a button; focus moves to the
 * new step's search box or heading.
 */
export function VehiclePicker({
  locale,
  text,
  confirmLabel,
  busy = false,
  onConfirm,
}: {
  locale: Locale;
  text: PickerText;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: (choice: VehicleChoice) => void;
}) {
  const [step, setStep] = useState<Step>("type");
  const [picked, setPicked] = useState<Picked>({});
  const [query, setQuery] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);
  const headingId = useId();

  const makes = useList(step === "make" && picked.vehicleType ? (s) => listMakes(picked.vehicleType!, s) : null, `make:${picked.vehicleType}`);
  const models = useList(step === "model" && picked.make ? (s) => listModels(picked.make!.id, s) : null, `model:${picked.make?.id}`);
  const generations = useList(
    step === "generation" && picked.model ? (s) => listGenerations(picked.model!.id, s) : null,
    `generation:${picked.model?.id}`,
  );

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    (searchRef.current ?? headingRef.current)?.focus();
  }, [step]);

  function go(next: Step, update: Picked) {
    setPicked((current) => ({ ...current, ...update }));
    setQuery("");
    setStep(next);
  }

  function back() {
    const order = STEPS.indexOf(step);
    let previous = STEPS[Math.max(0, order - 1)];
    // The engine step is skipped when a generation has no variants.
    if (previous === "variant" && (picked.generation?.variants.length ?? 0) === 0) previous = "year";
    setQuery("");
    setStep(previous);
  }

  const stepNumber = STEPS.indexOf(step) + 1;
  const titles: Record<Step, string> = {
    type: text.type,
    make: text.make,
    model: text.model,
    generation: text.generation,
    year: text.year,
    variant: text.variant,
    review: text.chosen,
  };

  const summary = [
    picked.make && nameIn(locale, picked.make),
    picked.model && nameIn(locale, picked.model),
    picked.year,
    picked.variant && nameIn(locale, picked.variant),
  ]
    .filter(Boolean)
    // In Arabic fonts "·" reads as a zero (٠): use the Arabic comma there.
    .join(locale === "ar" ? "، " : " · ");

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-fg-muted">{fillTemplate(text.stepOf, { step: stepNumber, total: STEPS.length })}</p>
        <h3 id={headingId} ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          {titles[step]}
        </h3>
        {summary && step !== "review" && <p className="text-sm text-fg-muted">{summary}</p>}
      </div>

      {step === "type" && (
        <OptionList
          label={text.type}
          options={VEHICLE_TYPES.map((type) => ({ key: type, label: text.types[type], icon: type === "car" ? <CarFront aria-hidden="true" className="size-8" /> : <Bike aria-hidden="true" className="size-8" /> }))}
          tiles
          onPick={(type) => go("make", { vehicleType: type as VehicleType, make: undefined, model: undefined, generation: undefined, year: undefined, variant: undefined })}
        />
      )}

      {step === "make" && (
        <SearchableStep text={text} query={query} setQuery={setQuery} searchRef={searchRef} list={makes} label={text.make}>
          {(items) => (
            <OptionList
              label={text.make}
              options={filterByName(items, query).map((make) => ({ key: make.id, label: nameIn(locale, make) }))}
              emptyLabel={text.noMatch}
              onPick={(id) => go("model", { make: items.find((m) => m.id === id), model: undefined, generation: undefined })}
            />
          )}
        </SearchableStep>
      )}

      {step === "model" && (
        <SearchableStep text={text} query={query} setQuery={setQuery} searchRef={searchRef} list={models} label={text.model}>
          {(items) => (
            <OptionList
              label={text.model}
              options={filterByName(items, query).map((model) => ({ key: model.id, label: nameIn(locale, model) }))}
              emptyLabel={text.noMatch}
              onPick={(id) => go("generation", { model: items.find((m) => m.id === id), generation: undefined })}
            />
          )}
        </SearchableStep>
      )}

      {step === "generation" && (
        <ListState text={text} list={generations}>
          {(items) => (
            <OptionList
              label={text.generation}
              options={items.map((g) => ({
                key: g.id,
                label: nameIn(locale, g),
                hint: `${g.yearFrom}–${g.yearTo ?? text.current}`,
              }))}
              emptyLabel={text.noMatch}
              onPick={(id) => go("year", { generation: items.find((g) => g.id === id), year: undefined, variant: undefined })}
            />
          )}
        </ListState>
      )}

      {step === "year" && picked.generation && (
        <OptionList
          label={text.year}
          grid
          options={yearsOf(picked.generation, new Date().getFullYear()).map((y) => ({ key: String(y), label: String(y) }))}
          onPick={(y) =>
            picked.generation!.variants.length > 0
              ? go("variant", { year: Number(y) })
              : go("review", { year: Number(y), variant: null })
          }
        />
      )}

      {step === "variant" && picked.generation && (
        <OptionList
          label={text.variant}
          options={[
            ...picked.generation.variants.map((v) => ({ key: v.id, label: nameIn(locale, v) })),
            { key: "", label: text.variantUnknown },
          ]}
          onPick={(id) => go("review", { variant: picked.generation!.variants.find((v) => v.id === id) ?? null })}
        />
      )}

      {step === "review" && picked.vehicleType && picked.make && picked.model && picked.generation && picked.year && (
        <div className="flex flex-col gap-4">
          <p className="text-lg font-medium" data-testid="picker-summary">
            {summary}
          </p>
          <Button
            size="lg"
            loading={busy}
            loadingLabel={text.loading}
            onClick={() =>
              onConfirm({
                vehicleType: picked.vehicleType!,
                make: picked.make!,
                model: picked.model!,
                generation: picked.generation!,
                year: picked.year!,
                variant: picked.variant ?? null,
              })
            }
          >
            {confirmLabel}
          </Button>
        </div>
      )}

      {step !== "type" && (
        <Button variant="ghost" onClick={back} disabled={busy} className="self-start">
          {text.back}
        </Button>
      )}
    </section>
  );
}

function ListState<T>({
  text,
  list,
  children,
}: {
  text: PickerText;
  list: { items: T[] | null; failed: boolean; retry: () => void };
  children: (items: T[]) => ReactNode;
}) {
  if (list.failed) {
    return (
      <Alert tone="danger" title={text.loadFailed}>
        <Button variant="secondary" size="sm" onClick={list.retry}>
          {text.retry}
        </Button>
      </Alert>
    );
  }
  if (!list.items) return <Spinner label={text.loading} />;
  return <>{children(list.items)}</>;
}

function SearchableStep<T>({
  text,
  query,
  setQuery,
  searchRef,
  list,
  label,
  children,
}: {
  text: PickerText;
  query: string;
  setQuery: (value: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  list: { items: T[] | null; failed: boolean; retry: () => void };
  label: string;
  children: (items: T[]) => ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Input
        ref={searchRef}
        type="search"
        label={`${text.search}: ${label}`}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
      />
      <ListState text={text} list={list}>
        {children}
      </ListState>
    </div>
  );
}

function OptionList({
  label,
  options,
  onPick,
  emptyLabel,
  grid = false,
  tiles = false,
}: {
  label: string;
  options: Array<{ key: string; label: string; hint?: string; icon?: ReactNode }>;
  onPick: (key: string) => void;
  emptyLabel?: string;
  grid?: boolean;
  /** Large icon tiles side by side (the vehicle type). */
  tiles?: boolean;
}) {
  if (options.length === 0) return <p className="text-fg-muted">{emptyLabel}</p>;
  if (tiles) {
    return (
      <ul aria-label={label} className="grid grid-cols-2 gap-3">
        {options.map((option) => (
          <li key={option.key}>
            <button
              type="button"
              onClick={() => onPick(option.key)}
              className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface p-4 font-display font-semibold transition-colors hover:border-brand hover:bg-brand-subtle"
            >
              {option.icon}
              {option.label}
            </button>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul aria-label={label} className={grid ? "grid grid-cols-3 gap-2 sm:grid-cols-4" : "flex flex-col gap-2"}>
      {options.map((option) => (
        <li key={option.key}>
          <button
            type="button"
            onClick={() => onPick(option.key)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 text-start transition-colors hover:border-fg-subtle hover:bg-surface-subtle"
          >
            <span className="font-medium">{option.label}</span>
            {option.hint && (
              <span dir="ltr" className="text-sm text-fg-muted">
                {option.hint}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
