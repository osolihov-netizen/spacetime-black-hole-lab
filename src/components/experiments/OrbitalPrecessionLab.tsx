import { useMemo, useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { Panel } from "@/components/lab/PageHeader";
import { PhysicsScene3D } from "@/components/experiments/PhysicsScene3D";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { schwarzschildPerihelionAdvance, solveKepler } from "@/lib/experiments";
import { G, M_SUN, YEAR } from "@/lib/physics";

const AU = 1.495978707e11;
const ARCSEC_PER_RADIAN = 206264.806247;
const DEFAULTS = { massSolar: 1, semiMajorAu: 0.3871, eccentricity: 0.2056 };
const DISPLAY_MAGNIFICATION = 5000;

export function OrbitalPrecessionLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const mass = params.massSolar * M_SUN;
  const semiMajorAxis = params.semiMajorAu * AU;
  const advancePerOrbit = schwarzschildPerihelionAdvance(mass, semiMajorAxis, params.eccentricity);
  const advanceArcsec = advancePerOrbit * ARCSEC_PER_RADIAN;
  const period = 2 * Math.PI * Math.sqrt(semiMajorAxis ** 3 / (G * mass));
  const orbitsPerCentury = (100 * YEAR) / period;
  const centuryAdvance = advanceArcsec * orbitsPerCentury;
  const { time, reset } = useExperimentTime(running, YEAR * 0.5, `${params.massSolar}:${params.semiMajorAu}:${params.eccentricity}`);
  const orbitCount = time / period;
  const phase = (2 * Math.PI * orbitCount) % (2 * Math.PI);
  const visualRotation = orbitCount * advancePerOrbit * DISPLAY_MAGNIFICATION * 180 / Math.PI;
  const eccentricAnomaly = solveKepler(phase, params.eccentricity);
  const scale = 165;
  const x = 350 + scale * (Math.cos(eccentricAnomaly) - params.eccentricity);
  const y = 235 - scale * Math.sqrt(1 - params.eccentricity ** 2) * Math.sin(eccentricAnomaly);
  const ellipseRy = scale * Math.sqrt(1 - params.eccentricity ** 2);
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const orbitLabel = useMemo(() => orbitCount.toFixed(2), [orbitCount]);

  return (
    <section className="space-y-5 border-t border-glass-border pt-8">
      <div>
        <div className="label-caps text-primary">Дополнительный эксперимент · 08</div>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Прецессия орбиты</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          В ньютоновской модели эллипс замыкается после каждого оборота. В общей теории относительности ближайшая к Солнцу точка орбиты постепенно поворачивается. Изменяйте массу центрального тела, размер и вытянутость орбиты.
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры орбиты">
            <div className="space-y-5">
              <SliderField id="precession-mass" label="Масса центрального тела" value={params.massSolar} min={0.5} max={5} step={0.1} displayValue={`${params.massSolar.toFixed(1)} M☉`} onChange={(massSolar) => patch({ massSolar })} hint="Увеличение массы усиливает релятивистский поворот орбиты." />
              <SliderField id="precession-axis" label="Большая полуось a" value={params.semiMajorAu} min={0.1} max={1.5} step={0.01} displayValue={`${params.semiMajorAu.toFixed(2)} а.е.`} onChange={(semiMajorAu) => patch({ semiMajorAu })} hint="Чем ближе орбита к центральному телу, тем заметнее эффект." />
              <SliderField id="precession-ecc" label="Эксцентриситет e" value={params.eccentricity} min={0.01} max={0.8} step={0.01} displayValue={params.eccentricity.toFixed(2)} onChange={(eccentricity) => patch({ eccentricity })} hint="e = 0 — окружность; чем ближе e к 1, тем более вытянут эллипс." />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => setRunning((value) => !value)} onReset={resetAll} />
        </div>
        <VisualizationPanel title="Поворот линии апсид" footer={`Поворот линии апсид в 3D-сцене визуально усилен в ${DISPLAY_MAGNIFICATION.toLocaleString("ru-RU")} раз. Численные значения прецессии справа не увеличиваются.`}>
          <PhysicsScene3D variant="precession" eccentricity={params.eccentricity} progress={orbitCount % 1} running={running} />
          <div className="mt-2 text-xs text-muted-foreground">Прошло оборотов: <span className="font-mono text-foreground">{orbitLabel}</span> · моделируемое время: <span className="font-mono text-foreground">{(time / YEAR).toFixed(2)} лет</span></div>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Поворот за оборот" value={advanceArcsec.toFixed(5)} unit="угл. сек." note="Физический угол, не увеличенный для рисунка." />
        <ValueCard label="Поворот за 100 лет" value={centuryAdvance.toFixed(3)} unit="угл. сек." note="Суммарная прецессия за столетие." />
        <ValueCard label="Орбитальный период" value={(period / 86400).toFixed(2)} unit="суток" note="Период по третьему закону Кеплера." />
        <ValueCard label="Накопленный поворот" value={(advanceArcsec * orbitCount).toFixed(5)} unit="угл. сек." note="Сколько перицентр сместился за время опыта." />
      </div>
      <ExperimentGuide title="С чем сравнивается прецессия?" reference="Сравниваем орбиту Ньютона, где эллипс сохраняет направление, с орбитой в слабом поле ОТО, где перицентр медленно поворачивается." observe="Смотрите, как после каждого оборота ближайшая к центральному телу точка смещается; физический угол указан отдельно от визуального увеличения." mechanism="Кривизна пространства-времени добавляет малую поправку к ньютоновской орбите. За много оборотов она накапливается в заметный поворот линии апсид." limits="Используется ведущая постньютоновская поправка для слабого поля и медленного движения; это не точная модель орбиты у горизонта." />
      <FormulaPanel title="Релятивистская поправка к орбите" formula="Δφ = 6πGM / [a c²(1 − e²)]">
        Δφ — дополнительный поворот перицентра за один оборот (в радианах); G — гравитационная постоянная; M — масса центрального тела; a — большая полуось; e — эксцентриситет; c — скорость света. Это ведущий порядок поправки ОТО для слабого поля и медленного движения. Для параметров Меркурия и массы Солнца получается около 43 угловых секунд за столетие — исторически важная проверка общей теории относительности.
      </FormulaPanel>
    </section>
  );
}
