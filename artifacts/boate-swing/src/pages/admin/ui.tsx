import type { ReactNode } from "react";
import { CheckCircle2, Clock, XCircle, Undo2 } from "lucide-react";

export function Card({ title, subtitle, children, actions, className = "" }: { title?: string; subtitle?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`bg-[#0f0f0f] border border-white/10 ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-4 px-6 pt-6">
          <div>
            {title && <h3 className="font-display text-2xl text-foreground">{title}</h3>}
            {subtitle && <div className="text-foreground/45 text-xs mt-1 max-w-2xl leading-relaxed">{subtitle}</div>}
          </div>
          {actions}
        </header>
      )}
      <div className="p-6">{children}</div>
    </section>
  );
}

export function StatTile({ label, value, hint, accent = false }: { label: string; value: ReactNode; hint?: ReactNode; accent?: boolean }) {
  return (
    <div className={`border p-5 ${accent ? "border-primary/50 bg-primary/[0.06]" : "border-white/10 bg-[#0f0f0f]"}`}>
      <p className="text-[10px] uppercase tracking-[0.3em] text-foreground/45">{label}</p>
      <p className={`mt-2 text-2xl md:text-3xl font-semibold tabular-nums ${accent ? "text-primary" : "text-foreground"}`}>{value}</p>
      {hint && <p className="text-[11px] text-foreground/40 mt-1">{hint}</p>}
    </div>
  );
}

const STATUS: Record<string, { label: string; cls: string; icon: typeof CheckCircle2 }> = {
  paid: { label: "Pago", cls: "text-emerald-300 border-emerald-400/40 bg-emerald-400/10", icon: CheckCircle2 },
  pending: { label: "Aguardando", cls: "text-amber-200 border-amber-300/40 bg-amber-300/10", icon: Clock },
  cancelled: { label: "Cancelado", cls: "text-foreground/50 border-white/20 bg-white/5", icon: XCircle },
  refunded: { label: "Estornado", cls: "text-red-300 border-red-400/40 bg-red-400/10", icon: Undo2 },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.cancelled;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[10px] uppercase tracking-widest whitespace-nowrap ${s.cls}`}>
      <Icon size={11} /> {s.label}
    </span>
  );
}

export function Btn({
  children,
  variant = "outline",
  className = "",
  ...rest
}: { children: ReactNode; variant?: "gold" | "outline" | "ghost" | "danger" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles = {
    gold: "bg-gold-gradient text-black font-bold",
    outline: "border border-primary/40 text-primary hover:bg-primary/10",
    ghost: "border border-white/10 text-foreground/60 hover:text-foreground hover:border-white/30",
    danger: "border border-red-400/40 text-red-300 hover:bg-red-400/10",
  }[variant];
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div>
      <label className="mix-label">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-foreground/40 mt-1.5 leading-relaxed">{hint}</p>}
    </div>
  );
}

export function Notice({ kind, children }: { kind: "ok" | "error" | "info" | "warn"; children: ReactNode }) {
  const cls = {
    ok: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
    error: "border-red-400/40 bg-red-400/10 text-red-200",
    info: "border-primary/30 bg-primary/5 text-foreground/75",
    warn: "border-amber-300/40 bg-amber-300/10 text-amber-100",
  }[kind];
  return <div className={`border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}
