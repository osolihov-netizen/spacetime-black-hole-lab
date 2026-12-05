import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { PhysicsScene3D } from "./PhysicsScene3D";
import { FormulaPanel, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { MASS_RANGE, simStore, useSimParams } from "@/lib/sim-store";
import { M_SUN, evaporationTime, formatDuration, formatLength, formatSci, gravitationalRadius, hawkingTemperature, horizonRadius, iscoRadius, schwarzschildRadius } from "@/lib/physics";

const PRESETS = [
  { label: "Звёздная · 10 M☉", logMass: 1 },
  { label: "Промежуточная · 10⁴ M☉", logMass: 4 },
  { label: "Стрелец A* · 4,3×10⁶ M☉", logMass: Math.log10(4.3e6) },
  { label: "Сверхмассивная · 10¹⁰ M☉", logMass: 10 },
];

export function BlackHoleLab() {
  const params = useSimParams();
  const kg = 10 ** params.logMass * M_SUN;
  const horizon = horizonRadius(params.spin);
  const isco = iscoRadius(params.spin);
  const horizonPixels = (horizon / 2) * 44;
  const iscoPixels = (isco / 2) * 44;

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="03" title="Чёрные дыры" kicker="Горизонт и диск">
        Изменяйте массу и безразмерное вращение a*. Параметры связаны с главной сценой: здесь можно точно сравнить радиус горизонта, внутреннюю устойчивую орбиту и квантовые оценки.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры объекта">
            <div className="space-y-5">
              <SliderField id="black-hole-mass" label="Масса" value={params.logMass} min={MASS_RANGE.min} max={MASS_RANGE.max} step={0.01} displayValue={`${formatSci(10 ** params.logMass)} M☉`} onChange={(logMass) => simStore.set({ logMass })} />
              <SliderField id="black-hole-spin" label="Вращение a*" value={params.spin} min={0} max={0.998} step={0.001} displayValue={params.spin.toFixed(3)} onChange={(spin) => simStore.set({ spin })} hint="a* = Jc/(GM²): 0 — решение Шварцшильда, значение близко к 1 — быстрое вращение." />
            </div>
          </Panel>
          <Panel title="Масштабы массы">
            <div className="grid gap-2">
              {PRESETS.map((preset) => <button key={preset.label} type="button" onClick={() => simStore.set({ logMass: preset.logMass })} className="rounded-md border border-glass-border px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{preset.label}</button>)}
            </div>
          </Panel>
        </div>
        <VisualizationPanel title="Горизонт и внутренняя устойчивая орбита" footer="Объёмная сцена вращающейся чёрной дыры: тёмная сфера — горизонт, светящееся кольцо — аккреционный диск. Это визуальная модель; физические радиусы горизонта и ISCO рассчитываются отдельно по параметрам Керра.">
          <PhysicsScene3D variant="black-hole" intensity={1 + params.spin * 2} progress={params.spin} />
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Радиус Шварцшильда r_s" value={formatLength(schwarzschildRadius(kg))} note={`${formatSci(schwarzschildRadius(kg))} м; для невращающейся массы.`} />
        <ValueCard label="Горизонт Керра r₊" value={formatLength(horizon * gravitationalRadius(kg))} note={`${horizon.toFixed(3)} r_g; внешний горизонт.`} />
        <ValueCard label="ISCO" value={formatLength(isco * gravitationalRadius(kg))} note={`${isco.toFixed(3)} r_g; проградная экваториальная орбита.`} />
        <ValueCard label="Температура Хокинга" value={formatSci(hawkingTemperature(kg))} unit="К" note="Для невращающейся нейтральной чёрной дыры." />
      </div>
      <ValueCard label="Оценка времени испарения" value={formatDuration(evaporationTime(kg))} note="Фотонная оценка ∝ M³ без учёта других типов частиц и поглощения фонового излучения." />
      <ExperimentGuide title="Что именно делает чёрную дыру чёрной?" reference="Сравниваем световые пути рядом с компактным объектом и далеко от него; наблюдатель находится далеко от системы и принимает фотоны." observe="Следите за горизонтом, ярким диском и изменением видимого пути света при изменении параметров." mechanism="Гравитация меняет геометрию пространства-времени. Свет движется по нулевым геодезическим; горизонт — граница, изнутри которой будущие световые пути не ведут наружу." limits="Изображение диска и линзирования схематично; оно не заменяет полноценный численный расчёт переноса излучения." />
      <FormulaPanel title="Масштаб и вращение" formula="r_s = 2GM/c² · r_g = GM/c² · r₊ = r_g(1 + √(1−a*²))">
        M — масса (кг), G — гравитационная постоянная, c — скорость света. ISCO вычисляется по точной формуле Бардина для проградной экваториальной орбиты. Температура Хокинга T = ℏc³/(8πGMk_B). Это идеализированная модель изолированной чёрной дыры без аккреционной обратной связи.
      </FormulaPanel>
    </div>
  );
}
