import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { casimirEnergyPerArea, casimirForce, casimirPressure } from "@/lib/experiments";
import { formatSci } from "@/lib/physics";

const CasimirScene = lazy(() => import("./CasimirScene"));

const DEFAULTS = { logDistance: Math.log10(100e-9), logArea: Math.log10(1e-4) };
const GAP_MIN = Math.log10(10e-9);
const GAP_MAX = Math.log10(10e-6);

/** Relative attraction on a log axis for the F(a) chart (a in metres). */
function relativeForce(a: number): number {
  const logMin = Math.log10(Math.abs(casimirPressure(10 ** GAP_MAX)));
  const logMax = Math.log10(Math.abs(casimirPressure(10 ** GAP_MIN)));
  const logP = Math.log10(Math.abs(casimirPressure(a)));
  return (logP - logMin) / (logMax - logMin);
}

export function CasimirLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const distance = 10 ** params.logDistance;
  const area = 10 ** params.logArea;
  const pressure = casimirPressure(distance);
  const force = casimirForce(distance, area);

  // Animated approach: while running, the plates drift towards the minimum gap.
  // Any slider change stops the drift (patch sets running = false).
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setParams((current) => {
        if (current.logDistance <= GAP_MIN) return current;
        return { ...current, logDistance: Math.max(GAP_MIN, current.logDistance - 0.015) };
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [running]);

  const effectiveLogDistance = params.logDistance;
  const effectiveDistance = 10 ** effectiveLogDistance;

  useEffect(() => {
    if (running && params.logDistance <= GAP_MIN) setRunning(false);
  }, [running, params.logDistance]);

  const toggleRunning = () => {
    if (!running && params.logDistance <= GAP_MIN) {
      setParams((current) => ({ ...current, logDistance: GAP_MAX }));
    }
    setRunning((value) => !value);
  };

  const patch = (value: Partial<typeof DEFAULTS>) => {
    setRunning(false);
    setParams((current) => ({ ...current, ...value }));
  };
  const reset = () => {
    setRunning(false);
    setResetVersion((value) => value + 1);
    setParams(DEFAULTS);
  };

  const chartPath = useMemo(() => {
    const points = Array.from({ length: 81 }, (_, index) => {
      const logA = GAP_MAX - ((GAP_MAX - GAP_MIN) * index) / 80;
      const x = 20 + ((logA - GAP_MIN) / (GAP_MAX - GAP_MIN)) * 400;
      const y = 180 - relativeForce(10 ** logA) * 160;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return points.join(" ");
  }, []);
  const markerX = ((effectiveLogDistance - GAP_MIN) / (GAP_MAX - GAP_MIN)) * 400;
  const markerY = 180 - relativeForce(effectiveDistance) * 160;

  const exampleForce = casimirForce(effectiveDistance, area);
  const examplePressure = casimirPressure(effectiveDistance);

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="04" title="Квантовый вакуум" kicker="Эффект Казимира">
        Приближайте две идеально проводящие пластины и наблюдайте, как ограничение электромагнитных мод вакуума создаёт измеримое притяжение. Флуктуации показаны как слои интенсивности поля, а не как частицы: виртуальные фотоны — не шарики, летающие между пластинами.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры пластин">
            <div className="space-y-5">
              <SliderField
                id="casimir-distance"
                label="Зазор a"
                value={effectiveLogDistance}
                min={GAP_MIN}
                max={GAP_MAX}
                step={0.005}
                displayValue={`${formatSci(effectiveDistance)} м · ${formatSci(effectiveDistance * 1e9)} нм`}
                onChange={(logDistance) => patch({ logDistance })}
                hint="Диапазон: от 10 нм до 10 мкм; шкала логарифмическая. При запуске пластины сближаются."
              />
              <SliderField
                id="casimir-area"
                label="Площадь S"
                value={params.logArea}
                min={-6}
                max={-2}
                step={0.01}
                displayValue={`${formatSci(area)} м²`}
                onChange={(logArea) => patch({ logArea })}
                hint="Площадь влияет на силу, но не на давление."
              />
              <div className="rounded-lg border border-glass-border p-3 text-xs leading-relaxed text-muted-foreground">
                Знак «минус» означает притяжение. При уменьшении зазора в 10 раз модуль давления возрастает в 10 000 раз.
              </div>
            </div>
          </Panel>
          <RunControls running={running} onToggle={toggleRunning} onReset={reset} />
        </div>
        <VisualizationPanel
          title="Трёхмерная модель: пластины и вакуум между ними"
          footer="Голубые слои — интенсивность флуктуаций электромагнитного поля (стоячие волны между пластинами), янтарные кривые — первые допустимые моды nπ/a. Стрелки показывают направление и относительную величину давления. Внутри зазора спектр мод дискретен, снаружи — непрерывен."
        >
          <Suspense fallback={<div className="h-[440px] w-full animate-pulse rounded-lg bg-background/40" />}>
            <CasimirScene gap={effectiveDistance} running={running} resetKey={resetVersion} />
          </Suspense>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ValueCard label="Давление P" value={formatSci(examplePressure)} unit="Па" note="Отрицательное давление направлено на сближение пластин." />
        <ValueCard label="Сила F = P·S" value={formatSci(exampleForce)} unit="Н" note={`Для площади ${formatSci(area)} м².`} />
        <ValueCard label="Энергия на площадь U/S" value={formatSci(casimirEnergyPerArea(effectiveDistance))} unit="Дж/м²" note="Отсчёт от бесконечно удалённых пластин." />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <VisualizationPanel title="Зависимость модуля давления от зазора" footer="Логарифмическая шкала по оси a (от 10 нм до 10 мкм). Модуль давления растёт как 1/a⁴: при сближении на один порядок давление увеличивается в 10 000 раз. Маркер — текущее положение.">
          <svg viewBox="0 0 440 220" className="h-[240px] w-full" role="img" aria-label="Логарифмический график модуля давления Казимира от зазора">
            <defs>
              <linearGradient id="casimir-chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--amber)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--amber)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line x1="20" y1="180" x2="420" y2="180" stroke="var(--glass-border)" />
            <line x1="20" y1="20" x2="20" y2="180" stroke="var(--glass-border)" />
            <path d={`${chartPath} L420,180 L20,180 Z`} fill="url(#casimir-chart-fill)" />
            <path d={chartPath} fill="none" stroke="var(--amber)" strokeWidth="2" />
            <circle cx={20 + markerX} cy={markerY} r="5" fill="var(--primary)" stroke="var(--foreground)" strokeWidth="1.5" />
            <text x="20" y="200" fill="var(--muted-foreground)" fontSize="11">a = 10 мкм</text>
            <text x="420" y="200" textAnchor="end" fill="var(--muted-foreground)" fontSize="11">10 нм</text>
            <text x="30" y="30" fill="var(--muted-foreground)" fontSize="11">|P|, лог. шкала</text>
          </svg>
        </VisualizationPanel>
        <Panel title="Пример расчёта">
          <div className="space-y-2 font-mono text-xs leading-relaxed text-muted-foreground">
            <p>a = {formatSci(effectiveDistance)} м</p>
            <p>P = −π²ℏc / (240·a⁴) = {formatSci(examplePressure)} Па</p>
            <p>F = P·S = {formatSci(examplePressure)} · {formatSci(area)} = {formatSci(exampleForce)} Н</p>
            <p className="text-foreground">Сила равна весу тела массой {formatSci(Math.abs(exampleForce) / 9.80665)} кг на Земле.</p>
          </div>
        </Panel>
      </div>
      <ExperimentGuide title="Что сравнивает эффект Казимира?" reference="Сравниваем энергию квантового поля при двух близких проводящих пластинах с энергией при большем расстоянии между ними." observe="Уменьшение зазора меняет спектр допустимых мод поля; сила быстро растёт при малом расстоянии." mechanism="Граничные условия пластин меняют вакуумные флуктуации поля. Разность энергий зависит от расстояния и проявляется как сила." limits="Идеальная формула — для идеальных проводников и нулевой температуры; реальные материалы и температура дают поправки." />
      <FormulaPanel title="Идеализированная формула Казимира" formula="P = −π²ℏc / (240a⁴)">
        ℏ = 1,0546×10⁻³⁴ Дж·с — приведённая постоянная Планка; c = 299 792 458 м/с — скорость света; a — зазор между пластинами (м); P — давление (Па); S — площадь пластин (м²); F = P·S — сила (Н). Формула справедлива для двух параллельных идеальных проводников при нулевой температуре, без краевых эффектов. Реальные материалы, температура и шероховатость меняют результат. Квантовые флуктуации — это колебания самого поля, а не частицы, летающие между пластинами.
      </FormulaPanel>
    </div>
  );
}
