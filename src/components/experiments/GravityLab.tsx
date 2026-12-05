import { lazy, Suspense, useState } from "react";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { PhysicsScene3D } from "./PhysicsScene3D";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { circularOrbitSpeed, newtonianForce, orbitalPeriod, orbitState } from "@/lib/experiments";
import { M_SUN, formatDuration, formatLength, formatSci } from "@/lib/physics";
const BinaryNeutronStarLab = lazy(() => import("@/components/experiments/BinaryNeutronStarLab").then((module) => ({ default: module.BinaryNeutronStarLab })));
const MainSequenceStarCollisionLab = lazy(() => import("@/components/experiments/MainSequenceStarCollisionLab").then((module) => ({ default: module.MainSequenceStarCollisionLab })));
const StellarSpaghettificationLab = lazy(() => import("@/components/experiments/StellarSpaghettificationLab").then((module) => ({ default: module.StellarSpaghettificationLab })));

const DEFAULTS = { logM1: Math.log10(5.9722e24), logM2: Math.log10(M_SUN), logDistance: Math.log10(1.495978707e11), eccentricity: 0.2, daysPerSecond: 20 };
const MAX_DISTANCE = 5e11;


export function GravityLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const [openNeutron, setOpenNeutron] = useState(false);
  const [openCollision, setOpenCollision] = useState(false);
  const [openTidal, setOpenTidal] = useState(false);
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
        <VisualizationPanel title="Орбиты относительно центра масс" footer="Трёхмерная система двух тел вращается вокруг общего центра масс. Орбитальная форма зависит от эксцентриситета; размеры звёзд визуально увеличены и не заданы в одном масштабе с расстоянием.">
          <PhysicsScene3D variant="binary-orbit" eccentricity={params.eccentricity} progress={(time / period) % 1} />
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
      <div className="space-y-3 border-t border-glass-border pt-7">
        <h2 className="font-display text-xl font-semibold">Дополнительные астрофизические сценарии</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">Тяжёлые 3D-сцены загружаются только по запросу. Это сохраняет ресурсы видеокарты и не блокирует открытие основной гравитационной лаборатории.</p>
        <div className="grid gap-3 md:grid-cols-3">
          <button type="button" aria-expanded={openNeutron} onClick={() => setOpenNeutron((value) => !value)} className="glass rounded-xl p-4 text-left transition-colors hover:bg-accent/40">
            <span className="label-caps text-primary">Сценарий 09</span><span className="mt-2 block font-medium">Слияние нейтронных звёзд</span><span className="mt-1 block text-xs text-muted-foreground">{openNeutron ? "Скрыть лабораторию" : "Открыть отдельную 3D-лабораторию"}</span>
          </button>
          <button type="button" aria-expanded={openCollision} onClick={() => setOpenCollision((value) => !value)} className="glass rounded-xl p-4 text-left transition-colors hover:bg-accent/40">
            <span className="label-caps text-primary">Сценарий 11</span><span className="mt-2 block font-medium">Столкновение обычных звёзд</span><span className="mt-1 block text-xs text-muted-foreground">{openCollision ? "Скрыть лабораторию" : "Открыть отдельную 3D-лабораторию"}</span>
          </button>
          <button type="button" aria-expanded={openTidal} onClick={() => setOpenTidal((value) => !value)} className="glass rounded-xl p-4 text-left transition-colors hover:bg-accent/40">
            <span className="label-caps text-primary">Сценарий 10</span><span className="mt-2 block font-medium">Приливное разрушение звезды</span><span className="mt-1 block text-xs text-muted-foreground">{openTidal ? "Скрыть лабораторию" : "Открыть отдельную 3D-лабораторию"}</span>
          </button>
        </div>
        {openNeutron && <Suspense fallback={<div className="glass rounded-xl p-5 text-sm text-muted-foreground">Загружается 3D-сцена слияния нейтронных звёзд…</div>}><BinaryNeutronStarLab /></Suspense>}
        {openCollision && <Suspense fallback={<div className="glass rounded-xl p-5 text-sm text-muted-foreground">Загружается 3D-сцена столкновения звёзд…</div>}><MainSequenceStarCollisionLab /></Suspense>}
        {openTidal && <Suspense fallback={<div className="glass rounded-xl p-5 text-sm text-muted-foreground">Загружается 3D-сцена приливного разрушения…</div>}><StellarSpaghettificationLab /></Suspense>}
      </div>
    </div>
  );
}
