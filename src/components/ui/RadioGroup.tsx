import { useId } from "react";
import { cx } from "@/lib/cx";
import type { SelectOption } from "./Select";

export interface RadioGroupProps {
  legend: string;
  name: string;
  options: readonly SelectOption[];
  defaultValue?: string;
  required?: boolean;
  error?: string;
  className?: string;
}

/** A fieldset of radio buttons; each option is a 44px-tall target. */
export function RadioGroup({ legend, name, options, defaultValue, required, error, className }: RadioGroupProps) {
  const baseId = useId();
  const errorId = error ? `${baseId}-error` : undefined;

  return (
    <fieldset
      className={cx("flex flex-col gap-1", className)}
      aria-invalid={error ? true : undefined}
      aria-describedby={errorId}
    >
      <legend className="mb-1 text-sm font-medium text-fg">
        {legend}
        {required && (
          <span aria-hidden="true" className="ms-1 text-danger-ink">
            *
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-x-6">
        {options.map((option) => {
          const id = `${baseId}-${option.value}`;
          return (
            <label key={option.value} htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                defaultChecked={option.value === defaultValue}
                required={required}
                className="size-5 accent-brand"
              />
              {option.label}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-danger-ink">
          {error}
        </p>
      )}
    </fieldset>
  );
}
