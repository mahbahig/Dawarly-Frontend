import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cx } from "@/lib/cx";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  /** Every input has a visible label (code-standards: Accessibility). */
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  ref?: Ref<HTMLInputElement>;
  /**
   * A control inside the end of the field, e.g. a show-password button. It
   * follows the input's own `dir`, so it sits where the typed text ends.
   */
  end?: ReactNode;
}

export function Input({ label, hint, error, id, className, required, end, ...rest }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className={cx("flex flex-col gap-1", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-fg">
        {label}
        {required && (
          <span aria-hidden="true" className="ms-1 text-danger">
            *
          </span>
        )}
      </label>
      <div dir={rest.dir} className="relative flex flex-col">
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          className={cx(
            "min-h-11 rounded-sm border bg-surface px-3 text-base text-fg",
            "placeholder:text-fg-muted",
            error ? "border-danger" : "border-border",
            end ? "pe-11" : undefined,
          )}
          {...rest}
        />
        {end && <div className="absolute inset-y-0 end-0 flex items-center">{end}</div>}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-fg-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
