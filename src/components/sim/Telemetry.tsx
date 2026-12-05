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
    <section className={`glass rounded-xl p-4 ${className}`} aria-label="Телеметрия симуляции">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="label-caps text-primary">Телеметрия</h2>
        <span className="rounded-sm border border-amber/30 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-amber">Наглядно</span>
      </header>
      <dl>
        <Row label="Время симуляции" value={formatSci(clock.t, 4)} unit="r_g/c" />
        <Row label="≙ физическое" value={formatDuration(tPhys)} />
        <Row label="Центральная масса" value={formatSci(10 ** p.logMass)} unit="M☉" />
        <Row label="Вращение a*" value={p.spin.toFixed(3)} />
        <Row label="Грав. радиус r_g" value={formatLength(gravitationalRadius(kg))} />
        <Row label="Горизонт r₊" value={horizonRadius(p.spin).toFixed(3)} unit="r_g" />
        <Row label="ISCO" value={iscoRadius(p.spin).toFixed(3)} unit="r_g" />
      </dl>
      <p className="mt-3 flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3 shrink-0" aria-hidden />
        Default-параметры симуляции, а не наблюдательные данные.
      </p>
    </section>
  );
}
