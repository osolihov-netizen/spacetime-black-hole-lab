import { useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { newtonianForce, orbitState } from "@/lib/experiments";
import { G, M_SUN, formatDuration, formatLength, formatSci } from "@/lib/physics";
import { PhysicsScene3D } from "./PhysicsScene3D";

const AU = 1.495978707e11;
const EARTH_MASS_SOLAR = 3.003e-6;
const DEFAULTS = { primarySolar: 1.2, secondaryLogSolar: Math.log10(0.8), semiMajorAu: 2, eccentricity: 0.35 };

export function OrbitalMotionLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const m1Solar = params.primarySolar;
  const m2Solar = 10 ** params.secondaryLogSolar;
  const m1 = m1Solar * M_SUN;
  const m2 = m2Solar * M_SUN;
  const totalMass = m1 + m2;
  const semiMajorAxis = params.semiMajorAu * AU;
  const period = 2 * Math.PI * Math.sqrt(semiMajorAxis ** 3 / (G * totalMass));
  const resetKey = [m1Solar, m2Solar, params.semiMajorAu, params.eccentricity].join(":");
  const { time, reset } = useExperimentTime(running, period / 14, resetKey);
  const state = orbitState(time, semiMajorAxis, params.eccentricity, m1, m2);
  const separation = Math.hypot(state.relativeX, state.relativeY);
  const relativeSpeed = Math.sqrt(G * totalMass * (2 / separation - 1 / semiMajorAxis));
  const force = newtonianForce(m1, m2, separation);
  const reducedMass = (m1 * m2) / totalMass;
  const kineticEnergy = 0.5 * reducedMass * relativeSpeed ** 2;
  const potentialEnergy = -(G * m1 * m2) / separation;
  const totalEnergy = kineticEnergy + potentialEnergy;
  const primarySpeed = relativeSpeed * m2 / totalMass;
  const secondarySpeed = relativeSpeed * m1 / totalMass;
  const massRatio = m2 / totalMass;
  const progress = ((time / period) % 1 + 1) % 1;
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const setSolarSystem = () => { setParams({ primarySolar: 1, secondaryLogSolar: Math.log10(EARTH_MASS_SOLAR), semiMajorAu: 1, eccentricity: 0.0167 }); setRunning(true); reset(); };
  const setBinary = () => { setParams({ primarySolar: 1.2, secondaryLogSolar: Math.log10(0.8), semiMajorAu: 2, eccentricity: 0.35 }); setRunning(true); reset(); };
  const setEccentric = () => { setParams({ ...params, eccentricity: 0.72 }); setRunning(true); reset(); };

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="03" title="Орбитальное движение" kicker="Задача двух тел">
        Два тела притягиваются и движутся вокруг общего центра масс. Меняйте массы, размер и форму орбиты: положение, скорости, расстояние, силу и энергию система пересчитывает по законам Ньютона на каждом шаге времени.
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры системы">
            <div className="space-y-5">
              <SliderField id="orbit-primary-mass" label="Масса тела A" value={params.primarySolar} min={0.1} max={5} step={0.05} displayValue={params.primarySolar.toFixed(2) + " M☉"} onChange={(primarySolar) => patch({ primarySolar })} hint="Масса первого тела в солнечных массах." />
              <SliderField id="orbit-secondary-mass" label="Масса тела B" value={params.secondaryLogSolar} min={-6} max={0.7} step={0.01} displayValue={formatSci(m2Solar) + " M☉"} onChange={(secondaryLogSolar) => patch({ secondaryLogSolar })} hint="Логарифмическая шкала позволяет выбрать и планету, и звезду-компаньон." />
              <SliderField id="orbit-semi-major" label="Большая полуось a" value={params.semiMajorAu} min={0.2} max={8} step={0.05} displayValue={params.semiMajorAu.toFixed(2) + " а.е."} onChange={(semiMajorAu) => patch({ semiMajorAu })} hint="Размер относительной орбиты; 1 а.е. — среднее расстояние Земля–Солнце." />
              <SliderField id="orbit-eccentricity" label="Эксцентриситет e" value={params.eccentricity} min={0} max={0.8} step={0.01} displayValue={params.eccentricity.toFixed(2)} onChange={(eccentricity) => patch({ eccentricity })} hint="0 — окружность; чем ближе к 1, тем более вытянут эллипс." />
            </div>
          </Panel>
          <Panel title="Готовые системы">
            <div className="grid gap-2">
              <button type="button" onClick={setSolarSystem} className="rounded-md border border-glass-border px-3 py-2 text-left text-xs transition-colors hover:bg-accent">Солнце — Земля</button>
              <button type="button" onClick={setBinary} className="rounded-md border border-glass-border px-3 py-2 text-left text-xs transition-colors hover:bg-accent">Двойная звезда</button>
              <button type="button" onClick={setEccentric} className="rounded-md border border-glass-border px-3 py-2 text-left text-xs transition-colors hover:bg-accent">Вытянутая орбита</button>
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => setRunning((value) => !value)} onReset={resetAll} />
        </div>

        <VisualizationPanel title="Движение вокруг общего центра масс" footer="Положение обоих тел вычисляется из решения уравнения Кеплера и закона сохранения импульса. Размеры звёзд и планет на экране увеличены и не соблюдают масштаб; расстояния и положения центров тел соответствуют выбранной двухтельной модели. Перетаскивайте сцену для обзора, колесо мыши — масштаб.">
          <PhysicsScene3D variant="orbital-motion" eccentricity={params.eccentricity} progress={progress} orbitalMassRatio={massRatio} height={600} running={running} />
          <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
            <div>Время: <span className="font-mono text-foreground">{formatDuration(time)}</span></div>
            <div>Обороты: <span className="font-mono text-foreground">{(time / period).toFixed(3)}</span></div>
            <div>Центр масс: <span className="font-mono text-foreground">неподвижен</span></div>
          </div>
        </VisualizationPanel>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Орбитальный период" value={formatDuration(period)} note="По третьему закону Кеплера для двух масс." />
        <ValueCard label="Текущее расстояние" value={formatLength(separation)} note="Расстояние между центрами тел A и B." />
        <ValueCard label="Сила притяжения" value={formatSci(force)} unit="Н" note="Мгновенная сила по закону Ньютона." />
        <ValueCard label="Относительная скорость" value={formatSci(relativeSpeed)} unit="м/с" note="Модуль относительной скорости; направление меняется по орбите." />
        <ValueCard label="Скорость тела A" value={formatSci(primarySpeed)} unit="м/с" note="Скорость относительно неподвижного барицентра." />
        <ValueCard label="Скорость тела B" value={formatSci(secondarySpeed)} unit="м/с" note="Скорость относительно неподвижного барицентра." />
        <ValueCard label="Кинетическая энергия" value={formatSci(kineticEnergy)} unit="Дж" note="Энергия движения в системе центра масс." />
        <ValueCard label="Полная механическая энергия" value={formatSci(totalEnergy)} unit="Дж" note="Сумма кинетической и потенциальной энергий; сохраняется." />
      </div>

      <ExperimentGuide title="Как проверить, что орбита рассчитана, а не нарисована?" reference="Система отсчёта — барицентр, общий центр масс двух тел. В нём суммарный импульс равен нулю, а тела движутся по эллипсам с общим фокусом в барицентре. Для Солнца и Земли барицентр находится почти в центре Солнца; для двух звёзд он может лежать между ними." observe="Сравните расстояния и скорости в перицентре и апоцентре. В ближайшей точке скорость максимальна, в дальней — минимальна. При изменении массы второго тела барицентр смещается, и орбита первого тела становится заметнее." mechanism="Гравитационная сила F = Gm₁m₂/r² непрерывно меняет направление скорости. Решение уравнения Кеплера M = E − e sin E задаёт положение на эллипсе с правильной неравномерной скоростью: тело проходит перицентр быстрее, чем апоцентр. Суммарный импульс сохраняется, поэтому оба тела движутся вокруг общего центра масс." limits="Это ньютоновская задача двух точечных тел без третьих тел, сопротивления, приливных деформаций и релятивистских поправок. В реальной многопланетной системе орбиты медленно возмущают другие тела. Визуальный размер объектов условный, а расчёт траекторий и телеметрии выполняется в СИ." />

      <FormulaPanel title="Уравнения, которые управляют симуляцией" formula="F = Gm₁m₂/r²    ·    T = 2π√[a³/G(m₁+m₂)]">
        <p>G — гравитационная постоянная; m₁ и m₂ — массы тел в килограммах; r — текущее расстояние между центрами; a — большая полуось относительной орбиты в метрах. Период учитывает обе массы, а не только центральную.</p>
        <p className="mt-2">Для координат решается уравнение Кеплера M = E − e sin E. Затем относительное положение раскладывается относительно барицентра: r₁ = −m₂/(m₁+m₂) · r, r₂ = m₁/(m₁+m₂) · r. Поэтому обе траектории и скорости автоматически согласованы с законом сохранения импульса.</p>
      </FormulaPanel>
    </div>
  );
}
