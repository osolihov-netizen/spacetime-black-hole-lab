import { Info } from "lucide-react";
import { M_SUN, formatDuration, formatLength, formatSci, gravitationalRadius, gravitationalTime, horizonRadius, iscoRadius } from "@/lib/physics";
import { useSimClock, useSimParams } from "@/lib/sim-store";

function Row({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-glass-border/60 py-2 last:border-0">
      <dt className="label-caps truncate">{label}</dt>
      <dd className="font-mono text-sm tabular-nums text-foreground">
        {value}{unit && <span className="ml-1 text-xs text-muted-foreground">{unit}</span>}
      </dd>
    </div>
  );
}

export function Telemetry({ className = "" }: { className?: string }) {
  const p = useSimParams();
  const clock = useSimClock(10);
  const kg = 10 ** p.logMass * M_SUN;
  const tPhys = clock.t * gravitationalTime(kg);
  return (
    <section className={`glass rounded-xl p-4 ${className}`} aria-label="Simulation telemetry">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="label-caps text-primary">Telemetry</h2>
        <span className="rounded-sm border border-amber/30 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-amber">Illustrative</span>
      </header>
      <dl>
        <Row label="Sim time" value={formatSci(clock.t, 4)} unit="r_g/c" />
        <Row label="≙ physical" value={formatDuration(tPhys)} />
        <Row label="Central mass" value={formatSci(10 ** p.logMass)} unit="M☉" />
        <Row label="Spin a*" value={p.spin.toFixed(3)} />
        <Row label="Grav. radius r_g" value={formatLength(gravitationalRadius(kg))} />
        <Row label="Horizon r₊" value={horizonRadius(p.spin).toFixed(3)} unit="r_g" />
        <Row label="ISCO" value={iscoRadius(p.spin).toFixed(3)} unit="r_g" />
      </dl>
      <p className="mt-3 flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3 shrink-0" aria-hidden />
        Default simulation parameters, not observational measurements.
      </p>
    </section>
  );
}
