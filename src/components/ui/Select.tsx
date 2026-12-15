import { useId, type SelectHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { controlClasses, errorClasses, hintClasses, labelClasses } from "./field";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> {
  label: string;
  options: readonly SelectOption[];
  /** Shown as the first, empty choice. */
  placeholder?: string;
  hint?: string;
  error?: string;
  id?: string;
}

/** Native select: works with the keyboard, screen readers and phone pickers out of the box. */
export function Select({ label, options, placeholder, hint, error, id, className, required, ...rest }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={selectId} className={labelClasses}>
        {label}
        {required && (
          <span aria-hidden="true" className="ms-1 text-danger-ink">
            *
          </span>
        )}
      </label>
      <select
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={controlClasses(Boolean(error), "ui-select h-11 cursor-pointer")}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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
