// A single badge component reused identically across every admin section
// (Titles, Users, Promo Codes, Audit Log, ...). Deliberately colorless per
// the admin design rules — the only accent color on these pages is reserved
// for primary actions/links/active-nav, so status here is carried by
// weight/border-style, not hue: solid = strong/positive, outline = muted,
// dashed = pending.
export default function StatusBadge({
  label,
  variant,
}: {
  label: string;
  variant: "solid" | "outline" | "dashed";
}) {
  const base =
    "inline-flex items-center rounded-[var(--admin-radius)] px-2 py-0.5 text-xs font-medium";

  const styles = {
    solid: "bg-[var(--admin-text)] text-white",
    outline: "border border-[var(--admin-border)] text-[var(--admin-text-secondary)]",
    dashed:
      "border border-dashed border-[var(--admin-border)] text-[var(--admin-text-secondary)]",
  } as const;

  return <span className={`${base} ${styles[variant]}`}>{label}</span>;
}
