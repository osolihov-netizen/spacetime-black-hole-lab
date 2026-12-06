import { PhysicsScene3D } from "./PhysicsScene3D";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { useEffect, useRef, useState } from "react";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { Panel } from "@/components/lab/PageHeader";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { circularBinaryInspiralTime, circularBinarySeparationAtProgress, circularBinaryWaveFrequency } from "@/lib/experiments";
import { C, G, M_SUN, formatDuration, formatSci } from "@/lib/physics";

const DEFAULTS = { mass1: 1.4, mass2: 1.4, separationKm: 500 };
const NEUTRON_STAR_RADIUS_KM = 12;

export function BinaryNeutronStarLab() {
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
  const initial = params.separationKm * 1000;
  const contact = 2 * NEUTRON_STAR_RADIUS_KM * 1000;
  const totalInspiral = circularBinaryInspiralTime(m1, m2, initial) - circularBinaryInspiralTime(m1, m2, contact);
  const { time, reset } = useExperimentTime(running, 1 / 45, `${params.mass1}:${params.mass2}:${params.separationKm}`);
  const progress = Math.min(1, time);
  const separation = circularBinarySeparationAtProgress(initial, contact, progress);
  const waveFrequency = circularBinaryWaveFrequency(m1, m2, Math.max(separation, contact));
  const orbitalSpeed = Math.sqrt((G * (m1 + m2)) / separation);
  const orbitalFrequency = waveFrequency / 2;
  const merged = progress >= 1;
  useEffect(() => { if (merged) setRunning(false); }, [merged]);
  const visualSeparation = 210 * separation / initial;
  const radius1 = 210 * NEUTRON_STAR_RADIUS_KM / params.separationKm;
  const radius2 = radius1;
  const angle = time * 55;
  const x1 = 350 - visualSeparation * (m2 / (m1 + m2)) * Math.cos(angle);
  const y1 = 205 - visualSeparation * (m2 / (m1 + m2)) * Math.sin(angle);
  const x2 = 350 + visualSeparation * (m1 / (m1 + m2)) * Math.cos(angle);
  const y2 = 205 + visualSeparation * (m1 / (m1 + m2)) * Math.sin(angle);
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const timeLeft = totalInspiral * (1 - progress);
  const speedOfLightFraction = orbitalSpeed / C;

  return (
    <section className="space-y-5 border-t border-glass-border pt-8">
      <div>
        <div className="label-caps text-primary">Отдельный сценарий · 09</div>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Слияние двух нейтронных звёзд</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Две сверхплотные звезды вращаются вокруг общего центра масс. Потеря энергии на гравитационные волны уменьшает орбиту: звёзды сближаются, частота волн растёт, затем начинается контакт и формирование общего остатка.
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры двойной системы">
            <div className="space-y-5">
              <SliderField id="binary-m1" label="Масса первой звезды" value={params.mass1} min={1.1} max={2.2} step={0.05} displayValue={`${params.mass1.toFixed(2)} M☉`} onChange={(mass1) => patch({ mass1 })} hint="Типичная масса нейтронной звезды — порядка массы Солнца." />
              <SliderField id="binary-m2" label="Масса второй звезды" value={params.mass2} min={1.1} max={2.2} step={0.05} displayValue={`${params.mass2.toFixed(2)} M☉`} onChange={(mass2) => patch({ mass2 })} hint="Меняйте массу и наблюдайте за смещением центра масс." />
              <SliderField id="binary-separation" label="Начальное расстояние" value={params.separationKm} min={150} max={1000} step={10} displayValue={`${params.separationKm} км`} onChange={(separationKm) => patch({ separationKm })} hint="Начальное расстояние между центрами звёзд." />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => { if (merged) reset(); setRunning((value) => !value); }} onReset={resetAll} />
        </div>
        <div ref={sceneRef}>
        <VisualizationPanel title="Орбитальное сближение" footer="Размеры звёзд и траектория схематические. Уменьшение орбиты до контакта рассчитано по формуле Питерса для круговой двойной системы в ведущем квадрупольном приближении. Сам процесс столкновения и остаток показаны условно, не как гидродинамическая или численная ОТО-симуляция.">
          <PhysicsScene3D variant="neutron-stars" progress={progress} intensity={1.25} running={running} />
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} /></div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>Начало вдохновения</span><span>{(progress * 100).toFixed(1)}%</span><span>Контакт</span></div>
        </VisualizationPanel>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Частота гравитационных волн" value={formatSci(waveFrequency, 4)} unit="Гц" note="Для круговой орбиты частота волн вдвое выше орбитальной." />
        <ValueCard label="Орбитальная скорость" value={formatSci(orbitalSpeed, 4)} unit="м/с" note={`${(speedOfLightFraction * 100).toFixed(2)}% скорости света в относительном движении.`} />
        <ValueCard label="Время до контакта" value={formatDuration(timeLeft)} note="Оценка по приближению Питерса от текущего состояния." />
        <ValueCard label="Ход сценария" value={`${(progress * 100).toFixed(1)}`} unit="%" note={merged ? "Стадия контакта достигнута." : "Анимация показывает эволюцию орбиты до контакта."} />
      </div>
      <ExperimentGuide title="Почему две нейтронные звезды сливаются?" reference="Сравниваем расстояние между центрами звёзд с суммой их радиусов и частоту орбиты на ранней и поздней стадиях." observe="При сближении орбита ускоряется, частота гравитационных волн растёт, затем звёзды касаются и возникает общий остаток." mechanism="Ускоренно движущиеся массы излучают гравитационные волны и теряют орбитальную энергию и угловой момент. Орбита сжимается — возникает характерный chirp-сигнал." limits="Финальная стадия показана художественно. Реальное слияние требует численной относительности, гидродинамики и модели состояния сверхплотного вещества." />
      <FormulaPanel title="Потеря энергии на гравитационные волны" formula="da/dt = −(64/5) G³ m₁m₂(m₁+m₂) / (c⁵a³)">
        Для круговой двойной системы ведущая оценка времени до слияния: t = 5c⁵a⁴ / [256G³m₁m₂(m₁+m₂)]. Здесь a — расстояние между центрами, m₁ и m₂ — массы звёзд. По мере уменьшения a частота гравитационных волн растёт. При сближении до нескольких радиусов звёзд слабополевое приближение перестаёт быть точным; реальная форма остатка зависит от уравнения состояния сверхплотного вещества и требует численной ОТО и гидродинамики.
      </FormulaPanel>
    </section>
  );
}
