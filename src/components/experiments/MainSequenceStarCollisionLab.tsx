import { useState } from "react";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { Panel } from "@/components/lab/PageHeader";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { mainSequenceRadiusSolar, radialCollisionKineticEnergy, radialCollisionSpeed } from "@/lib/experiments";
import { G, M_SUN, formatSci } from "@/lib/physics";

const R_SUN = 6.957e8;
const DEFAULTS = { mass1: 1, mass2: 1, initialDistanceSolar: 12 };
const DURATION = 24;

export function MainSequenceStarCollisionLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(false);
  const m1 = params.mass1 * M_SUN;
  const m2 = params.mass2 * M_SUN;
  const radius1Solar = mainSequenceRadiusSolar(params.mass1);
  const radius2Solar = mainSequenceRadiusSolar(params.mass2);
  const contactSolar = radius1Solar + radius2Solar;
  const initial = params.initialDistanceSolar * R_SUN;
  const contact = contactSolar * R_SUN;
  const { time, reset } = useExperimentTime(running, 1 / 30, `${params.mass1}:${params.mass2}:${params.initialDistanceSolar}`);
  const progress = Math.min(1, time / DURATION);
  const eased = progress * progress * (3 - 2 * progress);
  const separation = initial - (initial - contact) * eased;
  const speed = radialCollisionSpeed(m1, m2, initial, separation);
  const kineticEnergy = radialCollisionKineticEnergy(m1, m2, speed);
  const collided = progress >= 1;
  const center = 350;
  const visualGap = 270 * separation / initial;
  const visualRadius1 = Math.max(8, 34 * radius1Solar / Math.max(radius1Solar, radius2Solar));
  const visualRadius2 = Math.max(8, 34 * radius2Solar / Math.max(radius1Solar, radius2Solar));
  const x1 = center - visualGap / 2;
  const x2 = center + visualGap / 2;
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const totalMass = params.mass1 + params.mass2;
  const relativeAcceleration = (G * (m1 + m2)) / separation ** 2;

  return (
    <section className="space-y-5 border-t border-glass-border pt-8">
      <div>
        <div className="label-caps text-primary">Отдельный сценарий · 11</div>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Столкновение двух обычных звёзд</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Две звезды главной последовательности взаимно притягиваются. В этой упрощённой модели они начинают сближение из состояния покоя, ускоряются под действием гравитации, соприкасаются и образуют горячий общий остаток. Меняйте массы и начальное расстояние.
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры звёзд">
            <div className="space-y-5">
              <SliderField id="collision-star-mass1" label="Масса первой звезды" value={params.mass1} min={0.5} max={3} step={0.05} displayValue={`${params.mass1.toFixed(2)} M☉`} onChange={(mass1) => patch({ mass1 })} hint={`Оценочный радиус по модели главной последовательности: ${radius1Solar.toFixed(2)} R☉.`} />
              <SliderField id="collision-star-mass2" label="Масса второй звезды" value={params.mass2} min={0.5} max={3} step={0.05} displayValue={`${params.mass2.toFixed(2)} M☉`} onChange={(mass2) => patch({ mass2 })} hint={`Оценочный радиус: ${radius2Solar.toFixed(2)} R☉.`} />
              <SliderField id="collision-star-distance" label="Начальное расстояние" value={params.initialDistanceSolar} min={8} max={30} step={0.5} displayValue={`${params.initialDistanceSolar.toFixed(1)} R☉`} onChange={(initialDistanceSolar) => patch({ initialDistanceSolar })} hint="Расстояние между центрами звёзд в солнечных радиусах; должно превышать сумму их радиусов." />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => { if (collided) reset(); setRunning((value) => !value); }} onReset={resetAll} />
        </div>
        <VisualizationPanel title="Гравитационное сближение" footer="Движение рассчитано как радиальное падение двух тел из состояния покоя в ньютоновской модели; ход анимации условно ускорен и не является физическим временем. Радиусы звёзд оценены законом R/R☉ ≈ (M/M☉)^0,8. Реальный исход зависит от углового момента, вращения, магнитных полей, потери массы и гидродинамики; общий остаток здесь схематический.">
          <svg viewBox="0 0 700 410" className="h-[390px] w-full" role="img" aria-label="Две звезды главной последовательности сближаются и сливаются">
            <defs>
              <radialGradient id="collision-star-a"><stop offset="0" stopColor="#fff7ed" /><stop offset="0.3" stopColor="#fde68a" /><stop offset="0.72" stopColor="#f59e0b" /><stop offset="1" stopColor="#b45309" stopOpacity="0.25" /></radialGradient>
              <radialGradient id="collision-star-b"><stop offset="0" stopColor="#eff6ff" /><stop offset="0.35" stopColor="#93c5fd" /><stop offset="0.75" stopColor="#3b82f6" /><stop offset="1" stopColor="#1d4ed8" stopOpacity="0.2" /></radialGradient>
              <radialGradient id="collision-remnant"><stop offset="0" stopColor="#fff7ed" /><stop offset="0.24" stopColor="#fde68a" /><stop offset="0.58" stopColor="#fb923c" /><stop offset="1" stopColor="#ea580c" stopOpacity="0.1" /></radialGradient>
            </defs>
            <path d="M 60 205 H 640" stroke="var(--muted-foreground)" strokeOpacity="0.12" strokeDasharray="3 8" />
            {!collided ? (
              <g>
                <path d={`M ${x1} 205 Q 350 140 ${x2} 205`} stroke="var(--muted-foreground)" strokeOpacity="0.2" strokeDasharray="4 6" fill="none" />
                <circle cx={x1} cy="205" r={visualRadius1 * 2.4} fill="url(#collision-star-a)" opacity="0.26" />
                <circle cx={x2} cy="205" r={visualRadius2 * 2.4} fill="url(#collision-star-b)" opacity="0.26" />
                <circle cx={x1} cy="205" r={visualRadius1} fill="url(#collision-star-a)" stroke="#fde68a" strokeOpacity="0.65" />
                <circle cx={x2} cy="205" r={visualRadius2} fill="url(#collision-star-b)" stroke="#bfdbfe" strokeOpacity="0.65" />
                {progress > 0.5 && <path d={`M ${x1 + visualRadius1} 205 Q 350 ${180 - 18 * progress} ${x2 - visualRadius2} 205`} stroke="#fb923c" strokeWidth={2 + progress * 5} strokeOpacity={progress * 0.7} fill="none" />}
                <text x={x1} y="275" textAnchor="middle" fill="var(--foreground)" fontSize="12">Звезда 1</text>
                <text x={x2} y="275" textAnchor="middle" fill="var(--foreground)" fontSize="12">Звезда 2</text>
              </g>
            ) : (
              <g>
                <circle cx="350" cy="205" r="100" fill="url(#collision-remnant)" opacity="0.3" />
                <ellipse cx="350" cy="205" rx="88" ry="62" fill="url(#collision-remnant)" stroke="#fdba74" strokeWidth="1.5" />
                <path d="M 270 205 Q 350 110 430 205 Q 350 300 270 205" fill="none" stroke="#f97316" strokeOpacity="0.8" strokeWidth="2" />
                <path d="M 285 205 Q 350 145 415 205" fill="none" stroke="#fef3c7" strokeOpacity="0.8" strokeWidth="2" />
                <text x="350" y="330" textAnchor="middle" fill="var(--foreground)" fontSize="14">Общий горячий остаток</text>
              </g>
            )}
            <text x="350" y="38" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">{collided ? "Звёзды соприкоснулись · условный остаток" : "Гравитация ускоряет сближение"}</text>
            <text x="350" y="375" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">Схема не в масштабе · расстояние между центрами уменьшается</text>
          </svg>
          <div className="mt-3 text-xs text-muted-foreground">Ход сценария: <span className="font-mono text-foreground">{(progress * 100).toFixed(1)}%</span> · скорость сближения: <span className="font-mono text-foreground">{(speed / 1000).toFixed(1)} км/с</span></div>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Общая масса" value={totalMass.toFixed(2)} unit="M☉" note="Сумма масс до столкновения; часть вещества в реальности может быть выброшена." />
        <ValueCard label="Расстояние между центрами" value={formatSci(separation / R_SUN, 4)} unit="R☉" note="Сумма радиусов соответствует первому контакту." />
        <ValueCard label="Скорость сближения" value={formatSci(speed / 1000, 4)} unit="км/с" note="Ньютоновская оценка из закона сохранения энергии." />
        <ValueCard label="Кинетическая энергия" value={formatSci(kineticEnergy, 4)} unit="Дж" note="Энергия относительного движения двух тел перед контактом." />
      </div>
      <FormulaPanel title="Гравитационное ускорение и скорость столкновения" formula="v = √[2G(m₁+m₂)(1/r − 1/r₀)]">
        m₁ и m₂ — массы звёзд; r₀ — начальное расстояние между центрами; r — текущее расстояние; G — гравитационная постоянная. Формула следует из сохранения механической энергии для радиального падения из покоя. Ускорение относительного движения равно a = G(m₁+m₂)/r². Модель не учитывает столкновение газовых оболочек, ударные волны, излучение и изменение структуры звёзд.
      </FormulaPanel>
    </section>
  );
}
