import { useState } from "react";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { FormulaPanel, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { casimirEnergyPerArea, casimirForce, casimirPressure } from "@/lib/experiments";
import { formatSci } from "@/lib/physics";

const DEFAULTS = { logDistance: Math.log10(100e-9), logArea: Math.log10(1e-4) };

function modePath(left: number, right: number, y: number, mode: number): string {
  const points = Array.from({ length: 81 }, (_, index) => {
    const t = index / 80;
    const x = left + (right - left) * t;
    const yy = y + Math.sin(mode * Math.PI * t) * 9;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${yy.toFixed(1)}`;
  });
  return points.join(" ");
}

export function CasimirLab() {
  const [params, setParams] = useState(DEFAULTS);
  const distance = 10 ** params.logDistance;
  const area = 10 ** params.logArea;
  const pressure = casimirPressure(distance);
  const gap = 38 + ((params.logDistance - Math.log10(10e-9)) / (Math.log10(10e-6) - Math.log10(10e-9))) * 145;
  const left = 220 - gap / 2;
  const right = 220 + gap / 2;
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="04" title="Квантовый вакуум" kicker="Эффект Казимира">
        Приближайте две идеально проводящие пластины и наблюдайте, как ограничение электромагнитных мод вакуума создаёт измеримое притяжение.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Panel title="Параметры пластин">
          <div className="space-y-6">
            <SliderField id="casimir-distance" label="Зазор a" value={params.logDistance} min={Math.log10(10e-9)} max={Math.log10(10e-6)} step={0.005} displayValue={`${formatSci(distance)} м · ${formatSci(distance * 1e9)} нм`} onChange={(logDistance) => patch({ logDistance })} hint="Диапазон: от 10 нм до 10 мкм; шкала логарифмическая." />
            <SliderField id="casimir-area" label="Площадь S" value={params.logArea} min={-6} max={-2} step={0.01} displayValue={`${formatSci(area)} м²`} onChange={(logArea) => patch({ logArea })} hint="Площадь влияет на силу, но не на давление." />
            <div className="rounded-lg border border-glass-border p-3 text-xs leading-relaxed text-muted-foreground">
              Знак «минус» означает притяжение. При уменьшении зазора в 10 раз модуль давления возрастает в 10 000 раз.
            </div>
          </div>
        </Panel>
        <VisualizationPanel title="Моды поля между пластинами" footer="Схема показывает первые допустимые продольные моды k_z = nπ/a, а не частицы. Снаружи пластин спектр мод непрерывен. Зазор на схеме изменяется по логарифмической шкале.">
          <svg viewBox="0 0 440 330" className="h-[360px] w-full" role="img" aria-label="Две проводящие пластины и допустимые моды электромагнитного поля">
            <path d={`M${left},35 V285 M${right},35 V285`} stroke="var(--primary)" strokeWidth="10" strokeLinecap="round" />
            {[1, 2, 3].map((mode) => <path key={mode} d={modePath(left + 6, right - 6, 80 + mode * 55, mode)} fill="none" stroke="var(--amber)" strokeWidth="1.8" strokeOpacity={0.95 - mode * 0.12} />)}
            {[55, 95, 145, 205, 255].map((y, index) => <path key={y} d={modePath(30, left - 12, y, index % 3 + 1)} fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.35" />)}
            {[65, 120, 185, 240].map((y, index) => <path key={y} d={modePath(right + 12, 410, y, index % 2 + 1)} fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.35" />)}
            <path d={`M${left - 48},300 H${left - 12} M${left - 20},292 L${left - 10},300 L${left - 20},308 M${right + 48},300 H${right + 12} M${right + 20},292 L${right + 10},300 L${right + 20},308`} fill="none" stroke="var(--amber)" strokeWidth="1.5" />
            <text x={left} y="22" textAnchor="middle" fill="var(--primary)" fontSize="12">пластина 1</text>
            <text x={right} y="22" textAnchor="middle" fill="var(--primary)" fontSize="12">пластина 2</text>
            <text x="220" y="322" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">a = {formatSci(distance)} м</text>
          </svg>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ValueCard label="Давление P" value={formatSci(pressure)} unit="Па" note="Отрицательное давление направлено на сближение пластин." />
        <ValueCard label="Сила F = P·S" value={formatSci(casimirForce(distance, area))} unit="Н" note={`Для площади ${formatSci(area)} м².`} />
        <ValueCard label="Энергия на площадь U/S" value={formatSci(casimirEnergyPerArea(distance))} unit="Дж/м²" note="Отсчёт от бесконечно удалённых пластин." />
      </div>
      <FormulaPanel title="Идеализированная формула Казимира" formula="P = −π²ℏc / (240a⁴)">
        ℏ — приведённая постоянная Планка (Дж·с), c = 299 792 458 м/с, a — зазор (м), S — площадь (м²). Формула справедлива для двух параллельных идеальных проводников при нулевой температуре, без краевых эффектов. Реальные материалы, температура и шероховатость меняют результат.
      </FormulaPanel>
    </div>
  );
}
