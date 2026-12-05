import { PageHeader, Panel } from "@/components/lab/PageHeader";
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
        <VisualizationPanel title="Горизонт и внутренняя устойчивая орбита" footer="Схема в радиусах Шварцшильда r_s. Янтарное кольцо — внутренний край диска на ISCO, тёмная область — внешний горизонт событий r₊. Масса меняет физический масштаб, но не безразмерные отношения.">
          <svg viewBox="0 0 520 400" className="h-[410px] w-full" role="img" aria-label="Схема горизонта событий и внутренней устойчивой круговой орбиты">
            <defs><pattern id="hole-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="var(--glass-border)" strokeWidth="0.7" /></pattern></defs>
            <rect width="520" height="400" fill="url(#hole-grid)" />
            <g transform="translate(260 192) rotate(-12) scale(1 .48)">
              <circle r={iscoPixels + 9} fill="none" stroke="var(--amber)" strokeOpacity="0.18" strokeWidth="28" />
              <circle r={iscoPixels} fill="none" stroke="var(--amber)" strokeWidth="3" />
            </g>
            <circle cx="260" cy="192" r={horizonPixels + 7} fill="var(--amber)" fillOpacity="0.12" />
            <circle cx="260" cy="192" r={horizonPixels} fill="var(--background)" stroke="var(--amber)" strokeWidth="1.5" />
            <line x1="260" y1="192" x2={260 + horizonPixels} y2="192" stroke="var(--foreground)" strokeWidth="1" />
            <text x={260 + horizonPixels / 2} y="181" textAnchor="middle" fill="var(--foreground)" fontSize="12">r₊</text>
            <line x1="260" y1="192" x2="260" y2={192 - iscoPixels * 0.48} stroke="var(--primary)" strokeDasharray="4 4" />
            <text x="270" y={185 - iscoPixels * 0.48} fill="var(--primary)" fontSize="12">ISCO</text>
            <text x="260" y="365" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">r_s = {formatLength(schwarzschildRadius(kg))}</text>
          </svg>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Радиус Шварцшильда r_s" value={formatLength(schwarzschildRadius(kg))} note={`${formatSci(schwarzschildRadius(kg))} м; для невращающейся массы.`} />
        <ValueCard label="Горизонт Керра r₊" value={formatLength(horizon * gravitationalRadius(kg))} note={`${horizon.toFixed(3)} r_g; внешний горизонт.`} />
        <ValueCard label="ISCO" value={formatLength(isco * gravitationalRadius(kg))} note={`${isco.toFixed(3)} r_g; проградная экваториальная орбита.`} />
        <ValueCard label="Температура Хокинга" value={formatSci(hawkingTemperature(kg))} unit="К" note="Для невращающейся нейтральной чёрной дыры." />
      </div>
      <ValueCard label="Оценка времени испарения" value={formatDuration(evaporationTime(kg))} note="Фотонная оценка ∝ M³ без учёта других типов частиц и поглощения фонового излучения." />
      <FormulaPanel title="Масштаб и вращение" formula="r_s = 2GM/c² · r_g = GM/c² · r₊ = r_g(1 + √(1−a*²))">
        M — масса (кг), G — гравитационная постоянная, c — скорость света. ISCO вычисляется по точной формуле Бардина для проградной экваториальной орбиты. Температура Хокинга T = ℏc³/(8πGMk_B). Это идеализированная модель изолированной чёрной дыры без аккреционной обратной связи.
      </FormulaPanel>
    </div>
  );
}
