import { useId, type TextareaHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { controlClasses, errorClasses, hintClasses, labelClasses } from "./field";

export function Textarea({
  label,
  hint,
  error,
  id,
  className,
  required,
  rows = 4,
  ...rest
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & { label: string; hint?: string; error?: string; id?: string }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={fieldId} className={labelClasses}>
        {label}
        {required && (
          <span aria-hidden="true" className="ms-1 text-danger-ink">
            *
          </span>
        )}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={controlClasses(Boolean(error), "min-h-11 py-2.5")}
        {...rest}
      />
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
