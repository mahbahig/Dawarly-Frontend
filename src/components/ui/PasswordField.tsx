"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "./Input";

/** A password input with a show/hide eye; the button is named for screen readers in the page's language. */
export function PasswordField({
  showLabel,
  hideLabel,
  ...rest
}: Omit<ComponentProps<typeof Input>, "type" | "end"> & { showLabel: string; hideLabel: string }) {
  const [visible, setVisible] = useState(false);
  const label = visible ? hideLabel : showLabel;
  return (
    <Input
      type={visible ? "text" : "password"}
      dir="ltr"
      maxLength={128}
      {...rest}
      end={
        <button
          type="button"
          aria-label={label}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className="flex size-11 items-center justify-center rounded-md text-fg-muted transition-colors hover:text-fg"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-4.5" /> : <Eye aria-hidden="true" className="size-4.5" />}
        </button>
      }
    />
  );
}
