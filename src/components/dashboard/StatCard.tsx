import Link from "next/link";

type Tone = "wine" | "danger" | "warning" | "default";

const VALUE_CLASSES: Record<Tone, string> = {
  wine: "text-cream-50",
  danger: "text-danger-text",
  warning: "text-warning-text",
  default: "text-ink"
};

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  href
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: Tone;
  href?: string;
}) {
  const isWine = tone === "wine";
  const content = (
    <div
      className={`rounded-card border p-5 transition ${
        isWine ? "border-wine bg-wine" : "border-cream-400 bg-cream-100"
      } ${href ? "cursor-pointer hover:-translate-y-0.5" : ""}`}
    >
      <p className={`text-xs font-semibold uppercase tracking-wide ${isWine ? "text-cream-300" : "text-ink-muted"}`}>
        {label}
      </p>
      <p className={`mt-2.5 font-serif text-[32px] ${VALUE_CLASSES[tone]}`}>{value}</p>
      {hint && <p className={`mt-1 text-xs ${isWine ? "text-cream-300" : "text-ink-muted"}`}>{hint}</p>}
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
