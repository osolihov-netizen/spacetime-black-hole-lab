import { PhysicsScene3D } from "./PhysicsScene3D";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { useEffect, useRef, useState } from "react";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { Panel } from "@/components/lab/PageHeader";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { mainSequenceRadiusSolar, radialCollisionKineticEnergy, radialCollisionSpeed } from "@/lib/experiments";
import { M_SUN, formatSci } from "@/lib/physics";

const R_SUN = 6.957e8;
const DEFAULTS = { mass1: 1, mass2: 1, initialDistanceSolar: 12 };
const DURATION = 24;

export function MainSequenceStarCollisionLab() {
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
  const m1 = params.mass1 * M_SUN;
  const m2 = params.mass2 * M_SUN;
  const radius1Solar = mainSequenceRadiusSolar(params.mass1);
  const radius2Solar = mainSequenceRadiusSolar(params.mass2);
  const contactSolar = radius1Solar + radius2Solar;
  const initial = params.initialDistanceSolar * R_SUN;
  const contact = contactSolar * R_SUN;
  const { time, reset } = useExperimentTime(running, 1.2, `${params.mass1}:${params.mass2}:${params.initialDistanceSolar}`);
  const progress = Math.min(1, time / DURATION);
  const eased = progress * progress * (3 - 2 * progress);
  const separation = initial - (initial - contact) * eased;
  const speed = radialCollisionSpeed(m1, m2, initial, separation);
  const kineticEnergy = radialCollisionKineticEnergy(m1, m2, speed);
  const collided = progress >= 1;
  useEffect(() => { if (collided) setRunning(false); }, [collided]);
  const stage = progress < 0.38 ? "Гравитационное сближение" : progress < 0.66 ? "Соприкосновение звёздных оболочек" : progress < 0.88 ? "Ударная вспышка и выброс вещества" : "Горячий общий остаток";
  const center = 350;
  const visualGap = 270 * separation / initial;
  const visualScale = 270 / params.initialDistanceSolar;
  const visualRadius1 = radius1Solar * visualScale;
  const visualRadius2 = radius2Solar * visualScale;
  const x1 = center - visualGap / 2;
  const x2 = center + visualGap / 2;
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const totalMass = params.mass1 + params.mass2;

  return (
    <section className="space-y-5 border-t border-glass-border pt-8">
      <div>
        <div className="label-caps text-primary">Отдельный сценарий · 11</div>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Столкновение двух обычных звёзд</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Две звезды постепенно сближаются под действием гравитации. Затем их внешние слои сталкиваются, возникает яркая ударная вспышка, часть вещества выбрасывается наружу, а в центре формируется горячий вращающийся остаток. Запустите сценарий и наблюдайте все стадии; массы и начальное расстояние меняют расчёт энергии и скорости перед контактом.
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
        <div ref={sceneRef}>
        <VisualizationPanel title="Гравитационное сближение" footer="Движение рассчитано как радиальное падение двух тел из состояния покоя в ньютоновской модели; ход анимации условно ускорен и не является физическим временем. Радиусы звёзд оценены законом R/R☉ ≈ (M/M☉)^0,8. Реальный исход зависит от углового момента, вращения, магнитных полей, потери массы и гидродинамики; общий остаток здесь схематический.">
          <PhysicsScene3D variant="star-collision" progress={progress} intensity={1.2} running={running} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs"><span className="text-primary">{stage}</span><span className="font-mono text-muted-foreground">{(progress * 100).toFixed(1)}% · {(speed / 1000).toFixed(1)} км/с</span></div>
        </VisualizationPanel>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Общая масса" value={totalMass.toFixed(2)} unit="M☉" note="Сумма масс до столкновения; часть вещества в реальности может быть выброшена." />
        <ValueCard label="Расстояние между центрами" value={formatSci(separation / R_SUN, 4)} unit="R☉" note="Сумма радиусов соответствует первому контакту." />
        <ValueCard label="Скорость сближения" value={formatSci(speed / 1000, 4)} unit="км/с" note="Ньютоновская оценка из закона сохранения энергии." />
        <ValueCard label="Кинетическая энергия" value={formatSci(kineticEnergy, 4)} unit="Дж" note="Энергия относительного движения двух тел перед контактом." />
      </div>
      <ExperimentGuide title="Что сталкивается и что мы видим?" reference="Сравниваем расстояние между центрами звёзд с суммой их радиусов; скорость и энергию считаем для относительного движения пары." observe="Проследите последовательность: гравитационное сближение, контакт оболочек, ударная вспышка, выброс вещества и горячий остаток." mechanism="Гравитационная потенциальная энергия переходит в кинетическую. При контакте потоки плазмы тормозятся, нагреваются и создают ударные волны." limits="Радиальная модель упрощена: не учитывает орбитальный момент, магнитные поля, вращение и детальную гидродинамику. Итог зависит от параметров звёзд." />
      <FormulaPanel title="Гравитационное ускорение и скорость столкновения" formula="v = √[2G(m₁+m₂)(1/r − 1/r₀)]">
        m₁ и m₂ — массы звёзд; r₀ — начальное расстояние между центрами; r — текущее расстояние; G — гравитационная постоянная. Формула следует из сохранения механической энергии для радиального падения из покоя. Ускорение относительного движения равно a = G(m₁+m₂)/r². Модель не учитывает столкновение газовых оболочек, ударные волны, излучение и изменение структуры звёзд.
      </FormulaPanel>
    </section>
  );
}
