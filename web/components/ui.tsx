import type { ReactNode } from "react";

/* ── Brand mark: a lens inside an inspection frame ── */
export function Logo({ className = "", inverted = false, wordmark = true }: { className?: string; inverted?: boolean; wordmark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M2 7V2h5M17 2h5v5M22 17v5h-5M7 22H2v-5" stroke={inverted ? "#fff" : "#0c0d0f"} strokeWidth="2" />
        <circle cx="12" cy="12" r="5" stroke="#e4572e" strokeWidth="2" />
        <circle cx="12" cy="12" r="1.6" fill="#e4572e" />
      </svg>
      {wordmark && (
        <span className={`text-[15px] font-semibold tracking-[-0.02em] ${inverted ? "text-white" : "text-ink-950"}`}>
          Quote<span className="font-normal">Lens</span>
        </span>
      )}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div className="max-w-2xl">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Stripe-style settings row: explanation left, controls right. */
export function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-8 first:pt-0 last:border-b-0 lg:grid-cols-[260px_1fr] lg:gap-12">
      <div>
        <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink-950">{title}</h2>
        {description && <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const SEV: Record<string, string> = {
  minor: "border-sev-minor/25 bg-sev-minor-bg text-sev-minor",
  moderate: "border-sev-moderate/25 bg-sev-moderate-bg text-sev-moderate",
  severe: "border-sev-severe/25 bg-sev-severe-bg text-sev-severe",
};

export function SeverityChip({ severity }: { severity: string }) {
  const level = { minor: 1, moderate: 2, severe: 3 }[severity] ?? 0;
  return (
    <span className={`chip ${SEV[severity] ?? "border-line text-muted"}`}>
      <span className="flex gap-[2px]" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-2 w-[3px] rounded-[1px] ${i <= level ? "bg-current" : "bg-current opacity-20"}`} />
        ))}
      </span>
      {severity}
    </span>
  );
}

const STATUS: Record<string, { cls: string; label: string }> = {
  pending: { cls: "border-line-strong bg-paper text-ink-600", label: "Queued" },
  processing: { cls: "border-ink-900/15 bg-ink-950 text-white", label: "Analysing" },
  completed: { cls: "border-sev-minor/25 bg-sev-minor-bg text-sev-minor", label: "Quoted" },
  failed: { cls: "border-sev-severe/25 bg-sev-severe-bg text-sev-severe", label: "Failed" },
};

export function StatusChip({ status }: { status?: string | null }) {
  if (!status) return <span className="font-mono text-[11px] text-ink-300">n/a</span>;
  const s = STATUS[status] ?? { cls: "border-line text-muted", label: status };
  return (
    <span className={`chip ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === "processing" || status === "pending" ? "animate-pulse" : ""}`} />
      {s.label}
    </span>
  );
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  // Deterministic muted hue per name
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium text-ink-800"
      style={{ width: size, height: size, background: `hsl(${hue} 22% 90%)`, boxShadow: `inset 0 0 0 1px hsl(${hue} 18% 80%)` }}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] border border-line bg-paper text-ink-500">{icon}</div>}
      <div className="text-[14px] font-semibold text-ink-900">{title}</div>
      {children && <div className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{children}</div>}
    </div>
  );
}

export function Field({
  name, label, hint, def, type = "text", className = "", ...rest
}: { name: string; label: string; hint?: string; def?: string | number | null; type?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>{label}</label>
      <input suppressHydrationWarning className="input" id={name} name={name} type={type} defaultValue={def ?? ""} {...rest} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function shortId(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}
