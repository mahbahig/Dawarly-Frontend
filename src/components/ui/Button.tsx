import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle" | "on-brand";
export type ButtonSize = "sm" | "md" | "lg" | "xl";

// Primary is carbon blue with white text: the one action that moves things on. Secondary is
// paper with a firm border, ghost is bare, danger red, on-brand for the asphalt frame.
const VARIANTS: Record<ButtonVariant, string> = {
  primary: "btn-primary bg-brand text-brand-fg hover:bg-brand-hover active:bg-brand-active",
  secondary: "border-border-strong bg-surface text-fg hover:border-fg-subtle hover:bg-surface-subtle active:bg-surface-muted",
  subtle: "bg-surface-muted text-fg hover:bg-border",
  ghost: "bg-transparent text-fg hover:bg-surface-muted",
  danger: "btn-danger bg-danger text-white hover:bg-danger-ink",
  "on-brand": "bg-shell-overlay text-shell-fg hover:bg-shell-hover",
};

// md is 44px on touch screens (ui-context: touch targets), 40px with a mouse; sm 32px only with a mouse.
const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-11 gap-1.5 px-3 text-sm pointer-fine:min-h-8",
  md: "min-h-11 gap-2 px-4 text-base pointer-fine:min-h-10",
  lg: "min-h-12 gap-2 px-6 text-base",
  // The rider app: big targets, readable in the street.
  xl: "min-h-14 gap-2 px-6 text-lg",
};

/** The look of a button, for anything that should look like one (links included). */
export function buttonClasses({ variant = "primary", size = "md", fullWidth = false, className }: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  return cx(
    "inline-flex select-none items-center justify-center rounded-md border border-transparent font-display font-semibold whitespace-nowrap",
    "transition-[background-color,border-color,color,opacity] duration-(--duration-fast) ease-standard",
    "disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55",
    VARIANTS[variant],
    SIZES[size],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, disables the button and announces the busy state. */
  loading?: boolean;
  /** Accessible text for the spinner while loading. */
  loadingLabel?: string;
  fullWidth?: boolean;
  /** An icon before the label (lucide-react, size 16). */
  icon?: ReactNode;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingLabel = "…",
  fullWidth = false,
  icon,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading ? <Spinner label={loadingLabel} /> : icon}
      {children}
    </button>
  );
}

/** A link that looks like a button (navigation, not an action). Keeps the visitor's language. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  icon,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; icon?: ReactNode }) {
  return (
    <Link className={buttonClasses({ variant, size, fullWidth, className })} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
