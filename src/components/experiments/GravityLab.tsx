import { useMemo, useState } from "react";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { circularOrbitSpeed, newtonianForce, orbitalPeriod, orbitState } from "@/lib/experiments";
import { M_SUN, formatDuration, formatLength, formatSci } from "@/lib/physics";
import { BinaryNeutronStarLab } from "@/components/experiments/BinaryNeutronStarLab";
import { MainSequenceStarCollisionLab } from "@/components/experiments/MainSequenceStarCollisionLab";
import { StellarSpaghettificationLab } from "@/components/experiments/StellarSpaghettificationLab";

const DEFAULTS = { logM1: Math.log10(5.9722e24), logM2: Math.log10(M_SUN), logDistance: Math.log10(1.495978707e11), eccentricity: 0.2, daysPerSecond: 20 };
const MAX_DISTANCE = 5e11;

function pathFor(body: 1 | 2, period: number, a: number, e: number, m1: number, m2: number, scale: number): string {
  return Array.from({ length: 129 }, (_, index) => {
    const point = orbitState((period * index) / 128, a, e, m1, m2);
    const x = body === 1 ? point.x1 : point.x2;
    const y = body === 1 ? point.y1 : point.y2;
    return `${index === 0 ? "M" : "L"}${(x * scale).toFixed(2)},${(-y * scale).toFixed(2)}`;
  }).join(" ");
}

export function GravityLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const m1 = 10 ** params.logM1;
  const m2 = 10 ** params.logM2;
  const a = 10 ** params.logDistance;
  const period = orbitalPeriod(a, m1, m2);
  const resetKey = `${params.logM1}:${params.logM2}:${params.logDistance}:${params.eccentricity}`;
  const { time, reset } = useExperimentTime(running, params.daysPerSecond * 86400, resetKey);
  const state = orbitState(time, a, params.eccentricity, m1, m2);
  const scale = 210 / (a * (1 + params.eccentricity));
  const currentDistance = Math.hypot(state.relativeX, state.relativeY);
  const currentForce = newtonianForce(m1, m2, currentDistance);
  const paths = useMemo(() => ({
    first: pathFor(1, period, a, params.eccentricity, m1, m2, scale),
    second: pathFor(2, period, a, params.eccentricity, m1, m2, scale),
  }), [period, a, params.eccentricity, m1, m2, scale]);
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const r1 = Math.min(17, Math.max(5, 7 + (params.logM1 - 24) * 1.4));
  const r2 = Math.min(20, Math.max(5, 10 + (params.logM2 - 30) * 1.8));

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="02" title="Гравитационная лаборатория" kicker="Два тела">
        Исследуйте ньютоновское притяжение и движение двух масс вокруг общего центра масс. Расстояние задаёт большую полуось орбиты, а скорость анимации не меняет физический результат.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры системы">
            <div className="space-y-5">
              <SliderField id="gravity-m1" label="Масса m₁" value={params.logM1} min={20} max={27} step={0.01} displayValue={`${formatSci(m1)} кг`} onChange={(logM1) => patch({ logM1 })} />
              <SliderField id="gravity-m2" label="Масса m₂" value={params.logM2} min={27} max={32} step={0.01} displayValue={`${formatSci(m2)} кг`} onChange={(logM2) => patch({ logM2 })} />
              <SliderField id="gravity-distance" label="Большая полуось a" value={params.logDistance} min={9} max={Math.log10(MAX_DISTANCE)} step={0.005} displayValue={`${formatLength(a)} · ${formatSci(a)} м`} onChange={(logDistance) => patch({ logDistance })} />
              <SliderField id="gravity-eccentricity" label="Эксцентриситет e" value={params.eccentricity} min={0} max={0.85} step={0.01} displayValue={params.eccentricity.toFixed(2)} onChange={(eccentricity) => patch({ eccentricity })} hint="0 — окружность; чем ближе к 1, тем вытянутее эллипс." />
              <SliderField id="gravity-rate" label="Скорость моделирования" value={params.daysPerSecond} min={1} max={100} step={1} displayValue={`${params.daysPerSecond} сут/с`} onChange={(daysPerSecond) => patch({ daysPerSecond })} />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => setRunning((value) => !value)} onReset={resetAll} />
        </div>
        <VisualizationPanel title="Орбиты относительно центра масс" footer="Траектории рассчитаны по решению уравнения Кеплера. Размеры тел условны; центр масс неподвижен. Изменение масс меняет период и распределение орбит, расстояние — масштаб траекторий.">
          <svg viewBox="-270 -230 540 460" className="h-[430px] w-full" role="img" aria-label="Рассчитанные орбиты двух тел вокруг общего центра масс">
            <defs><pattern id="gravity-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="var(--glass-border)" strokeWidth="0.7" /></pattern></defs>
            <rect x="-270" y="-230" width="540" height="460" fill="url(#gravity-grid)" />
            <line x1="-250" x2="250" y1="0" y2="0" stroke="var(--glass-border)" strokeDasharray="4 6" />
            <line x1="0" x2="0" y1="-210" y2="210" stroke="var(--glass-border)" strokeDasharray="4 6" />
            <path d={paths.first} fill="none" stroke="var(--primary)" strokeWidth="1.4" strokeOpacity="0.65" />
            <path d={paths.second} fill="none" stroke="var(--amber)" strokeWidth="1.4" strokeOpacity="0.65" />
            <circle cx={state.x1 * scale} cy={-state.y1 * scale} r={r1} fill="var(--primary)" />
            <circle cx={state.x2 * scale} cy={-state.y2 * scale} r={r2} fill="var(--amber)" />
            <circle r="3" fill="var(--foreground)" /><text x="8" y="-8" fill="var(--muted-foreground)" fontSize="11">центр масс</text>
            <text x={state.x1 * scale} y={-state.y1 * scale - r1 - 9} textAnchor="middle" fill="var(--primary)" fontSize="12">m₁</text>
            <text x={state.x2 * scale} y={-state.y2 * scale - r2 - 9} textAnchor="middle" fill="var(--amber)" fontSize="12">m₂</text>
          </svg>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <ValueCard label="Сила притяжения F" value={formatSci(currentForce)} unit="Н" note="Мгновенная сила — пересчитывается при движении тел." />
        <ValueCard label="Текущее расстояние r" value={formatLength(currentDistance)} unit="м" note="Расстояние между центрами тел в данный момент." />
        <ValueCard label="Орбитальный период T" value={formatDuration(period)} note="Полный оборот по выбранному эллипсу." />
        <ValueCard label="Круговая скорость при a" value={formatSci(circularOrbitSpeed(m1, m2, a))} unit="м/с" note="Скорость сравнения для e = 0." />
        <ValueCard label="Модельное время" value={formatDuration(time)} note={`Ускорение: ${params.daysPerSecond} сут за секунду.`} />
      </div>
      <FormulaPanel title="Закон всемирного тяготения" formula="F(t) = G·m₁·m₂ / r(t)²">
        G = 6,6743 × 10⁻¹¹ м³·кг⁻¹·с⁻², массы — в килограммах, r(t) — мгновенное расстояние между телами в метрах. Для эллиптической орбиты r меняется со временем; большая полуось a используется для вычисления периода:  T = 2π√(a³/(G(m₁+m₂))). Это ньютоновская модель без релятивистских поправок и возмущений от других тел.
      </FormulaPanel>
      <BinaryNeutronStarLab />
      <MainSequenceStarCollisionLab />
      <StellarSpaghettificationLab />
    </div>
  );
}
