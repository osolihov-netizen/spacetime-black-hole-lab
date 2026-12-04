import { Pause, Play, RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { formatSci } from "@/lib/physics";
import { MASS_RANGE, simStore, useSimParams } from "@/lib/sim-store";

function Field({ id, label, value, children }: { id: string; label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="label-caps">{label}</label>
        <span className="font-mono text-xs tabular-nums text-foreground">{value}</span>
      </div>
      {children}
    </div>
  );
}

export function ControlPanel({ className = "" }: { className?: string }) {
  const p = useSimParams();
  return (
    <section className={`glass rounded-xl p-4 ${className}`} aria-label="Simulation controls">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="label-caps text-primary">Controls</h2>
        <div className="flex gap-1.5">
          <button
            onClick={() => simStore.set({ paused: !p.paused })}
            aria-label={p.paused ? "Resume simulation" : "Pause simulation"}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-glass-border bg-primary/10 px-2.5 text-xs text-primary transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {p.paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            {p.paused ? "Resume" : "Pause"}
          </button>
          <button
            onClick={() => simStore.reset()}
            aria-label="Reset parameters and time"
            className="inline-flex size-8 items-center justify-center rounded-md border border-glass-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RotateCcw className="size-3.5" aria-hidden />
          </button>
        </div>
      </header>
      <div className="space-y-5">
        <Field id="mass" label="Mass" value={`${formatSci(10 ** p.logMass)} M☉`}>
          <Slider id="mass" aria-label="Black hole mass" min={MASS_RANGE.min} max={MASS_RANGE.max} step={0.01} value={[p.logMass]} onValueChange={(v) => simStore.set({ logMass: v[0] ?? p.logMass })} />
        </Field>
        <Field id="spin" label="Spin a*" value={p.spin.toFixed(3)}>
          <Slider id="spin" aria-label="Black hole spin" min={0} max={0.998} step={0.001} value={[p.spin]} onValueChange={(v) => simStore.set({ spin: v[0] ?? p.spin })} />
        </Field>
        <Field id="speed" label="Time rate" value={`${p.speed.toFixed(2)}×`}>
          <Slider id="speed" aria-label="Simulation speed" min={0.1} max={4} step={0.05} value={[p.speed]} onValueChange={(v) => simStore.set({ speed: v[0] ?? p.speed })} />
        </Field>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="flex cursor-pointer items-center justify-between rounded-md border border-glass-border px-3 py-2 text-xs transition-colors hover:bg-accent/60">
            Lensing
            <Switch checked={p.lensing} onCheckedChange={(c) => simStore.set({ lensing: c })} aria-label="Gravitational lensing" />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-md border border-glass-border px-3 py-2 text-xs transition-colors hover:bg-accent/60">
            Grid
            <Switch checked={p.grid} onCheckedChange={(c) => simStore.set({ grid: c })} aria-label="Equatorial grid overlay" />
          </label>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Spin moves the inner disk edge (ISCO) and horizon; mass sets the physical scale and framing.
        </p>
      </div>
    </section>
  );
}
