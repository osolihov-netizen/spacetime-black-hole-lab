import { useEffect, useRef, useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { SpaghettificationScene3D } from "./SpaghettificationScene3D";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { Panel } from "@/components/lab/PageHeader";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { tidalAccelerationAcrossStar, tidalDisruptionRadius, tidalToSelfGravityRatio } from "@/lib/experiments";
import { G, M_SUN, formatSci } from "@/lib/physics";

const SOLAR_RADIUS = 6.957e8;
const DEFAULTS = { blackHoleMass: 1e6, distanceInTidalRadii: 2.5 };

export function StellarSpaghettificationLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (!("IntersectionObserver" in window)) { setRunning(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setRunning(true); observer.disconnect(); }
    }, { rootMargin: "0px 0px -15% 0px" });
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);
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
  const progress = Math.min(1, time * 2.1);
  useEffect(() => { if (progress >= 1) setRunning(false); }, [progress]);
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
          Звезда из 1800 частиц проходит мимо сверхмассивной чёрной дыры. Приливные силы считаются по закону тяготения: когда они превышают собственное притяжение звезды, она вытягивается в длинный поток, а часть вещества падает в дыру. Сцену можно вращать мышью. Изменяйте массу чёрной дыры и расстояние наибольшего сближения в долях радиуса приливного разрушения rₜ.
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры системы">
            <div className="space-y-5">
              <SliderField id="spaghettification-mass" label="Масса чёрной дыры" value={params.blackHoleMass} min={1e5} max={1e9} step={1e5} displayValue={`${(params.blackHoleMass / 1e6).toFixed(2)} млн M☉`} onChange={(blackHoleMass) => patch({ blackHoleMass })} hint="Масса задаётся в диапазоне от 100 тысяч до миллиарда масс Солнца." />
              <SliderField id="spaghettification-distance" label="Расстояние от центра чёрной дыры" value={params.distanceInTidalRadii} min={0.8} max={5} step={0.05} displayValue={`${params.distanceInTidalRadii.toFixed(2)} rₜ`} onChange={(distanceInTidalRadii) => patch({ distanceInTidalRadii })} hint="1 rₜ — оценочный порог, где приливное воздействие сравнимо с самогравитацией звезды. Меньше 1 rₜ — разрушение становится вероятнее." />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => { if (progress >= 1) reset(); setRunning((value) => !value); }} onReset={resetAll} />
        </div>
        <div ref={sceneRef}>
        <VisualizationPanel title="Как звезду растягивают приливные силы" footer="Сцена — упрощённая ньютоновская модель частиц, а не гидродинамический расчёт. Отношение масс в кадре масштабировано (реальное порядка миллиона к одному не помещается в сцену), поэтому форма потока качественная. Релятивистские эффекты не учитываются.">
          <SpaghettificationScene3D progress={progress} running={running} beta={1 / params.distanceInTidalRadii} massRatio={50 + (450 * (Math.log10(params.blackHoleMass) - 5)) / 4} horizonFraction={schwarzschild / tidalRadius} />
          <div className="mt-3 text-xs text-muted-foreground">Стадия приближения: <span className="font-mono text-foreground">{(progress * 100).toFixed(0)}%</span> · индекс приливной деформации (условный): <span className="font-mono text-foreground">{visibleStretch.toFixed(2)}×</span></div>
        </VisualizationPanel>
        </div>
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
      <ExperimentGuide title="Почему звезда вытягивается в «спагетти»?" reference="Сравниваем притяжение ближней и дальней сторон звезды, а приливное воздействие — с собственной гравитацией звезды." observe="По мере приближения звезда вытягивается, образуются изогнутые потоки; возвращающееся вещество может сталкиваться с потоком и нагреваться, а часть вещества выбрасывается наружу." mechanism="Гравитационное поле неоднородно: ближняя сторона ускоряется сильнее дальней. Разность ускорений растягивает объект вдоль радиуса и сжимает поперёк." limits="Порог приливного разрушения оценочный. Реальная форма потоков и выброса зависит от структуры звезды, орбиты и релятивистской гидродинамики; здесь показана упрощённая модель частиц с масштабированным отношением масс." />
      <FormulaPanel title="Приливное ускорение и предел разрушения" formula="Δa ≈ 2GM•R★/r³    ·    rₜ ≈ R★(M•/M★)^(1/3)">
        Δa — разность ускорений на противоположных сторонах звезды; M• — масса чёрной дыры; R★ и M★ — радиус и масса звезды; r — расстояние между центрами. Радиус rₜ — приближённая оценка, где приливное воздействие становится сравнимым с самогравитацией. Если rₜ меньше радиуса горизонта, звезда может быть поглощена целиком до видимого разрушения. В реальности результат зависит от структуры звезды, её орбиты, вращения и релятивистских эффектов.
      </FormulaPanel>
    </section>
  );
}
