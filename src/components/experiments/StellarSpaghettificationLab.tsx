import { useState } from "react";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { Panel } from "@/components/lab/PageHeader";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { tidalAccelerationAcrossStar, tidalDisruptionRadius, tidalToSelfGravityRatio } from "@/lib/experiments";
import { G, M_SUN, formatSci } from "@/lib/physics";

const SOLAR_RADIUS = 6.957e8;
const DEFAULTS = { blackHoleMass: 1e6, distanceInTidalRadii: 2.5 };

export function StellarSpaghettificationLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const blackHoleMass = params.blackHoleMass * M_SUN;
  const starMass = M_SUN;
  const starRadius = SOLAR_RADIUS;
  const tidalRadius = tidalDisruptionRadius(blackHoleMass, starMass, starRadius);
  const schwarzschild = (2 * G * blackHoleMass) / (299792458 ** 2);
  const distance = tidalRadius * params.distanceInTidalRadii;
  const ratio = tidalToSelfGravityRatio(blackHoleMass, starMass, starRadius, distance);
  const tidalAcceleration = tidalAccelerationAcrossStar(blackHoleMass, starRadius, distance);
  const disruptsOutsideHorizon = tidalRadius > schwarzschild;
  const { time, reset } = useExperimentTime(running, 0.025, `${params.blackHoleMass}:${params.distanceInTidalRadii}`);
  const phase = time * 2.1;
  const stretch = 1 + Math.min(3.2, Math.max(0, ratio - 0.12) * 0.52);
  const visibleStretch = disruptsOutsideHorizon ? stretch : 1;
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const swallowedWhole = !disruptsOutsideHorizon;

  return (
    <section className="space-y-5 border-t border-glass-border pt-8">
      <div>
        <div className="label-caps text-primary">Отдельный сценарий · 10</div>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Спагеттификация звезды</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Ближняя к чёрной дыре сторона звезды притягивается сильнее дальней. Разность гравитационного ускорения растягивает звезду вдоль направления к чёрной дыре и сжимает поперёк. Изменяйте массу чёрной дыры и расстояние до звезды.
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры системы">
            <div className="space-y-5">
              <SliderField id="spaghettification-mass" label="Масса чёрной дыры" value={params.blackHoleMass} min={1e5} max={1e9} step={1e5} displayValue={`${(params.blackHoleMass / 1e6).toFixed(2)} млн M☉`} onChange={(blackHoleMass) => patch({ blackHoleMass })} hint="Масса задаётся в диапазоне от 100 тысяч до миллиарда масс Солнца." />
              <SliderField id="spaghettification-distance" label="Расстояние до центра" value={params.distanceInTidalRadii} min={0.8} max={5} step={0.05} displayValue={`${params.distanceInTidalRadii.toFixed(2)} rₜ`} onChange={(distanceInTidalRadii) => patch({ distanceInTidalRadii })} hint="rₜ — оценка радиуса приливного разрушения для звезды солнечной массы и радиуса." />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => setRunning((value) => !value)} onReset={resetAll} />
        </div>
        <VisualizationPanel title="Приливное растяжение" footer="Звезда и линии растяжения показаны схематически, не в масштабе. Деформация иллюстрирует направление приливных сил, а не результат гидродинамического расчёта. Приливный радиус оценён ньютоновской формулой; для близких орбит вокруг чёрной дыры нужны релятивистские поправки.">
          <svg viewBox="0 0 700 410" className="h-[390px] w-full" role="img" aria-label="Звезда растягивается приливными силами по направлению к чёрной дыре">
            <defs>
              <radialGradient id="spaghettification-star"><stop offset="0" stopColor="#fff7ed" /><stop offset="0.35" stopColor="#fbbf24" /><stop offset="0.8" stopColor="#f97316" /><stop offset="1" stopColor="#7c2d12" stopOpacity="0.3" /></radialGradient>
              <radialGradient id="spaghettification-hole"><stop offset="0" stopColor="#64748b" stopOpacity="0.15" /><stop offset="0.65" stopColor="#020617" /><stop offset="1" stopColor="#000" /></radialGradient>
              <radialGradient id="spaghettification-disk"><stop offset="0" stopColor="#fef3c7" stopOpacity="0.95" /><stop offset="0.4" stopColor="#f97316" stopOpacity="0.75" /><stop offset="1" stopColor="#7c2d12" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse cx="160" cy="205" rx="115" ry="31" fill="url(#spaghettification-disk)" transform="rotate(-12 160 205)" />
            <circle cx="160" cy="205" r="67" fill="url(#spaghettification-hole)" stroke="#94a3b8" strokeOpacity="0.25" />
            <circle cx="160" cy="205" r="42" fill="#020617" stroke="#64748b" strokeWidth="1.5" />
            <path d="M 105 170 Q 160 145 215 170 M 105 240 Q 160 265 215 240" fill="none" stroke="#f97316" strokeOpacity="0.55" strokeWidth="2" />
            {swallowedWhole ? (
              <g>
                <path d="M 270 205 Q 340 145 410 205 Q 340 265 270 205" fill="none" stroke="var(--muted-foreground)" strokeDasharray="4 6" strokeOpacity="0.5" />
                <circle cx="475" cy="205" r="24" fill="url(#spaghettification-star)" />
                <text x="475" y="260" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">Звезда поглощается целиком</text>
              </g>
            ) : (
              <g transform={`translate(475 205) rotate(${Math.sin(phase) * 3})`}>
                <ellipse cx="0" cy="0" rx={24 * visibleStretch} ry={24 / Math.sqrt(visibleStretch)} fill="url(#spaghettification-star)" stroke="#fed7aa" strokeWidth="1.5" />
                <path d={`M ${-24 * visibleStretch} 0 Q 0 ${-10 / visibleStretch} ${24 * visibleStretch} 0`} fill="none" stroke="#fff7ed" strokeOpacity="0.7" strokeWidth="1.5" />
                <path d={`M ${-24 * visibleStretch} 0 L ${-44 * visibleStretch} -5 M ${24 * visibleStretch} 0 L ${44 * visibleStretch} 5`} stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}
            <path d="M 238 205 L 300 205" stroke="var(--muted-foreground)" strokeDasharray="3 6" strokeOpacity="0.5" />
            <text x="160" y="310" textAnchor="middle" fill="var(--foreground)" fontSize="12">Чёрная дыра</text>
            <text x="475" y="310" textAnchor="middle" fill="var(--foreground)" fontSize="12">Звезда солнечного типа</text>
            <text x="350" y="28" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">Направление приливного растяжения</text>
            <path d="M 420 70 L 290 70" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M 290 70 L 300 64 M 290 70 L 300 76" stroke="#fbbf24" strokeWidth="1.5" fill="none" />
            <text x="350" y="55" textAnchor="middle" fill="#fbbf24" fontSize="10">К центру чёрной дыры</text>
          </svg>
          <div className="mt-3 text-xs text-muted-foreground">Модельное время: <span className="font-mono text-foreground">{time.toFixed(1)} с</span> · коэффициент растяжения на схеме: <span className="font-mono text-foreground">{visibleStretch.toFixed(2)}×</span></div>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Радиус приливного разрушения" value={formatSci(tidalRadius, 4)} unit="м" note="Оценка rₜ = R★(Mчд/M★)^(1/3)." />
        <ValueCard label="Радиус горизонта" value={formatSci(schwarzschild, 4)} unit="м" note="Радиус Шварцшильда для невращающейся чёрной дыры." />
        <ValueCard label="Приливное ускорение" value={formatSci(tidalAcceleration, 4)} unit="м/с²" note="Разность ускорения между ближней и дальней сторонами звезды." />
        <ValueCard label="Приливная сила / самогравитация" value={formatSci(ratio, 3)} unit="×" note="Порядок отношения приливного воздействия к собственной гравитации звезды." />
      </div>
      <div className="rounded-xl border border-glass-border p-4 text-sm leading-relaxed text-muted-foreground">
        {swallowedWhole
          ? "Для выбранной массы чёрной дыры радиус приливного разрушения находится внутри горизонта событий. Звезда может пересечь горизонт раньше, чем будет разорвана приливными силами снаружи — её поглощение целиком более вероятно."
          : ratio >= 1
            ? "Приливное воздействие сравнимо с самогравитацией или превосходит её. Звезда становится неустойчивой и может начать разрушаться, образуя вытянутый поток вещества."
            : "Приливные силы пока слабее собственной гравитации звезды. По мере приближения отношение будет быстро расти примерно как 1/r³."}
      </div>
      <FormulaPanel title="Приливное ускорение и предел разрушения" formula="Δa ≈ 2GM•R★/r³    ·    rₜ ≈ R★(M•/M★)^(1/3)">
        Δa — разность ускорений на противоположных сторонах звезды; M• — масса чёрной дыры; R★ и M★ — радиус и масса звезды; r — расстояние между центрами. Радиус rₜ — приближённая оценка, где приливное воздействие становится сравнимым с самогравитацией. Если rₜ меньше радиуса горизонта, звезда может быть поглощена целиком до видимого разрушения. В реальности результат зависит от структуры звезды, её орбиты, вращения и релятивистских эффектов.
      </FormulaPanel>
    </section>
  );
}
