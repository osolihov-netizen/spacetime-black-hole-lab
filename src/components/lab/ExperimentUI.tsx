import { Pause, Play, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Slider } from "@/components/ui/slider";

export function SliderField({ id, label, value, min, max, step, displayValue, onChange, hint }: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="label-caps">{label}</label>
        <output htmlFor={id} className="text-right font-mono text-xs tabular-nums text-foreground">{displayValue}</output>
      </div>
      <Slider id={id} aria-label={label} min={min} max={max} step={step} value={[value]} onValueChange={(values) => onChange(values[0] ?? value)} />
      {hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function RunControls({ running, onToggle, onReset, disabled = false }: {
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Управление ходом опыта">
      <button type="button" disabled={disabled} onClick={onToggle} className="inline-flex h-9 items-center gap-2 rounded-md border border-glass-border bg-primary/10 px-3 text-xs text-primary transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40">
        {running ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
        {running ? "Пауза" : "Запустить"}
      </button>
      <button type="button" onClick={onReset} className="inline-flex h-9 items-center gap-2 rounded-md border border-glass-border px-3 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <RotateCcw className="size-3.5" aria-hidden /> Сбросить
      </button>
      <span className="ml-auto font-mono text-[10px] tracking-[0.14em] text-muted-foreground" role="status">{running ? "ОПЫТ ИДЁТ" : "ПАУЗА"}</span>
    </div>
  );
}

export function ValueCard({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return (
    <div className="rounded-lg border border-glass-border bg-background/30 p-3.5">
      <div className="label-caps">{label}</div>
      <div className="mt-2 font-mono text-base tabular-nums text-foreground">
        {value}{unit && <span className="ml-1 text-xs text-muted-foreground">{unit}</span>}
      </div>
      {note && <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );
}

export function FormulaPanel({ title, formula, children }: { title: string; formula: string; children: ReactNode }) {
  return (
    <section className="glass rounded-xl p-5">
      <h2 className="label-caps text-primary">{title}</h2>
      <p className="mt-4 overflow-x-auto font-mono text-lg leading-relaxed text-foreground sm:text-xl">{formula}</p>
      <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function VisualizationPanel({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="glass overflow-hidden rounded-xl">
      <header className="flex items-center justify-between border-b border-glass-border px-4 py-3">
        <h2 className="label-caps text-primary">{title}</h2>
        <span className="font-mono text-[9px] tracking-widest text-muted-foreground">МОДЕЛЬ В РЕАЛЬНОМ ВРЕМЕНИ</span>
      </header>
      <div className="p-4 sm:p-5">{children}</div>
      {footer && <div className="border-t border-glass-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">{footer}</div>}
    </section>
  );
}
