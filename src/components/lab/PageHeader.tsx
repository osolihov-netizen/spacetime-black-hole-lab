import type { ReactNode } from "react";

export function PageHeader({ index, title, kicker, children }: { index: string; title: string; kicker: string; children?: ReactNode }) {
  return (
    <header className="max-w-3xl">
      <div className="label-caps text-primary">Module {index} · {kicker}</div>
      <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{children}</p>}
    </header>
  );
}

export function Readout({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="glass rounded-lg p-4">
      <div className="label-caps">{label}</div>
      <div className="mt-2 font-mono text-lg tabular-nums">{value}</div>
      {note && <div className="mt-1 text-xs text-muted-foreground">{note}</div>}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`glass rounded-xl p-5 ${className}`}>
      <h2 className="label-caps mb-4 text-primary">{title}</h2>
      {children}
    </section>
  );
}
