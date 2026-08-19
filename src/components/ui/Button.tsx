import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-coral text-cream-50 hover:bg-coral-hover",
  secondary: "bg-transparent text-ink border border-cream-400 hover:bg-cream-200",
  ghost: "text-ink-muted hover:bg-cream-200",
  danger: "border border-danger-border text-danger-text bg-transparent hover:bg-danger-bg"
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`rounded-md px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
