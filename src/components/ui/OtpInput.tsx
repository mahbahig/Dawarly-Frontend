"use client";

import { useId, useState, type Ref } from "react";
import { cx } from "@/lib/cx";
import { toAsciiDigits } from "@/lib/phone";
import { errorClasses, hintClasses, labelClasses } from "./field";

/**
 * A one-time code as separate boxes (Mahmoud's pattern for every code in the
 * product: sign-in, sign-up, password reset, admin two-step verification).
 *
 * One real input lies transparently over the boxes, so there is a single
 * labelled field for screen readers, phones can fill it from the SMS
 * (autocomplete="one-time-code"), pasting the whole code works, and backspace
 * and selection behave natively. Arabic-Indic digits become 0–9; anything
 * else is dropped. Codes read left to right in both languages.
 */
export function OtpInput({
  label,
  name,
  hint,
  error,
  length = 6,
  required = false,
  autoFocus = false,
  id,
  ref,
  center = false,
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  length?: number;
  required?: boolean;
  autoFocus?: boolean;
  id?: string;
  ref?: Ref<HTMLInputElement>;
  /** Centre the label, boxes and help (centred cards such as two-step verification). */
  center?: boolean;
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);
  // Groups of three (123 456), as on the reference design.
  const half = Math.ceil(length / 2);

  return (
    <div className={cx("flex flex-col gap-1.5", center && "items-center text-center")}>
      <label htmlFor={inputId} className={labelClasses}>
        {label}
        {required && (
          <span aria-hidden="true" className="ms-1 text-danger-ink">
            *
          </span>
        )}
      </label>
      <div dir="ltr" className="relative flex w-fit items-center gap-2" data-testid="otp-input">
        {Array.from({ length }, (_, i) => {
          const isActive = focused && i === active;
          return (
            <span
              key={i}
              aria-hidden="true"
              className={cx(
                "flex size-12 items-center justify-center rounded-md border bg-surface font-mono text-xl font-semibold text-fg transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
                i === half && "ms-3",
                isActive ? "border-focus ring-3 ring-focus/25" : error ? "border-danger" : "border-border-control",
              )}
            >
              {value[i] ?? (isActive ? <span className="h-6 w-px animate-pulse bg-fg" /> : null)}
            </span>
          );
        })}
        <input
          ref={ref}
          id={inputId}
          name={name}
          value={value}
          onChange={(event) => {
            const digits = toAsciiDigits(event.target.value).replace(/\D/g, "");
            if (digits.length <= length) setValue(digits);
            // Full already and one more key: keep the code as it is.
            else if (value.length === length && digits.length === length + 1 && digits.startsWith(value)) return;
            // A whole code pasted or filled over a partial one: the new code wins.
            else setValue(digits.slice(-length));
          }}
          onFocus={(event) => {
            setFocused(true);
            // Typing always continues at the end of the code.
            const end = event.currentTarget.value.length;
            event.currentTarget.setSelectionRange(end, end);
          }}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          required={required}
          autoFocus={autoFocus}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
        />
      </div>
      {hint && (
        <p id={hintId} className={hintClasses}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={errorClasses}>
          {error}
        </p>
      )}
    </div>
  );
}
