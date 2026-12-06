import { useMemo, useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { PhysicsScene3D as SpacetimeVisualization } from "./PhysicsScene3D";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { schwarzschildLightDeflection } from "@/lib/experiments";
import { OrbitalPrecessionLab } from "@/components/experiments/OrbitalPrecessionLab";
import { M_SUN, formatDuration, formatSci, schwarzschildRadius, staticTimeDilation } from "@/lib/physics";

const DEFAULTS = { massSolar: 5, radiusRs: 3, impactRs: 12 };

export function GeneralRelativityLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const mass = params.massSolar * M_SUN;
  const rs = schwarzschildRadius(mass);
  const observerRadius = params.radiusRs * rs;
  const impactParameter = params.impactRs * rs;
  const clockRate = staticTimeDilation(mass, observerRadius);
  const deflection = schwarzschildLightDeflection(mass, impactParameter);
  const deflectionDegrees = deflection * 180 / Math.PI;
  const { time, reset } = useExperimentTime(running, 1, `${params.massSolar}:${params.radiusRs}:${params.impactRs}`);
  const properTime = time * clockRate;
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const rayOffset = Math.min(80, deflectionDegrees * 5);
  const gridPaths = useMemo(() => {
    const curves: string[] = [];
    for (let i = 0; i <= 8; i += 1) {
      const x = 65 + i * 71;
      const dx = x - 350;
      const depth = 118 * Math.exp(-(dx * dx) / 33000);
      curves.push(`M ${x} 130 Q ${350 + dx * 0.34} ${130 + depth * 1.8} ${350 + dx * 0.72} ${130 + depth}`);
    }
    for (let i = 0; i <= 8; i += 1) {
      const y = 145 + i * 19;
      const depth = Math.max(0, 115 - i * 12);
      curves.push(`M 65 ${y} Q 350 ${y + depth} 635 ${y}`);
    }
    return curves;
  }, []);

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="07" title="Общая теория относительности" kicker="Гравитация и геометрия">
        Исследуйте три эффекта гравитации: искривление геометрии пространства, замедление хода часов рядом с массивным телом и отклонение света. Числа рассчитываются по метрике Шварцшильда и слабополевому приближению для луча.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Массивное тело и наблюдатель">
            <div className="space-y-5">
              <SliderField id="gr-mass" label="Масса M" value={params.massSolar} min={1} max={30} step={0.5} displayValue={`${params.massSolar} M☉`} onChange={(massSolar) => patch({ massSolar })} hint="Масса задаёт радиус Шварцшильда и физический масштаб системы." />
              <SliderField id="gr-radius" label="Радиус наблюдателя r / rₛ" value={params.radiusRs} min={1.05} max={20} step={0.05} displayValue={`${params.radiusRs.toFixed(2)} rₛ`} onChange={(radiusRs) => patch({ radiusRs })} hint="Статический наблюдатель находится вне горизонта событий: r > rₛ." />
              <SliderField id="gr-impact" label="Параметр удара луча b / rₛ" value={params.impactRs} min={10} max={30} step={0.1} displayValue={`${params.impactRs.toFixed(1)} rₛ`} onChange={(impactRs) => patch({ impactRs })} hint="Для луча используется слабополевое приближение; поэтому b не меньше 10 rₛ." />
            </div>
          </Panel>
          <RunControls running={running} onToggle={() => setRunning((value) => !value)} onReset={resetAll} />
        </div>
        <VisualizationPanel title="Искривление пространства и путь света" footer="Объёмная сетка иллюстрирует геометрию пространства-времени вокруг массы. Это наглядная визуализация, а не численное решение уравнений Эйнштейна; отклонение света рассчитывается отдельно в слабополевом приближении.">
          <SpacetimeVisualization variant="spacetime" intensity={params.massSolar / 8} eccentricity={params.radiusRs} orbitalMassRatio={params.impactRs / 30} progress={time % 1} running={running} />
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-primary" />Сетка пространства</span>
            <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-amber-400" />Отклонённый свет</span>
            <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-background ring-1 ring-primary" />Массивное тело</span>
          </div>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Радиус Шварцшильда rₛ" value={formatSci(rs)} unit="м" note={`Для массы ${params.massSolar} масс Солнца.`} />
        <ValueCard label="Ход часов dτ/dt" value={formatSci(clockRate, 5)} note="Сколько секунд проходит у наблюдателя за 1 секунду вдали от массы." />
        <ValueCard label="Отклонение света α" value={formatSci(deflectionDegrees, 5)} unit="°" note={`Параметр удара b = ${params.impactRs.toFixed(1)} rₛ.`} />
        <ValueCard label="Время вдали / рядом" value={formatDuration(time)} unit={`/ ${formatDuration(properTime)}`} note="Слева — далёкие часы, справа — часы статического наблюдателя." />
      </div>
      <ExperimentGuide title="Относительно какого наблюдателя меняется ход часов?" reference="Сравниваем часы неподвижного наблюдателя на заданном радиусе r с часами далёкого наблюдателя, где гравитационное поле практически исчезает." observe="Передвигайте наблюдателя к радиусу Шварцшильда: локальные часы накапливают меньше времени на каждую секунду далёких часов; луч света отклоняется возле массы." mechanism="Масса и энергия задают геометрию пространства-времени. Разные мировые линии между событиями могут иметь разную собственную длительность; свет следует геодезическим этой геометрии." limits="Формула часов относится к статическому наблюдателю вне горизонта. Вблизи горизонта статическое удержание требует огромного ускорения; отклонение луча здесь дано в слабополевом приближении." />
      <FormulaPanel title="Формулы ОТО для метрики Шварцшильда" formula="dτ/dt = √(1 − rₛ/r)     rₛ = 2GM/c²">
        dτ — собственное время неподвижных часов на радиусе r; dt — координатное время далёкого наблюдателя. Чем ближе часы к горизонту rₛ, тем медленнее они идут относительно далёких часов. Для света в слабом поле: α ≈ 4GM/(bc²) = 2rₛ/b, где b — параметр удара луча. Это не формула для фотона, проходящего вплотную к горизонту: там требуется полное решение уравнений геодезических.
      </FormulaPanel>
      <Panel title="Как читать эксперимент">
        <div className="grid gap-3 md:grid-cols-3 text-sm leading-relaxed text-muted-foreground">
          <div><strong className="text-foreground">1. Геометрия.</strong> Масса искривляет пространство-время. Сетка показывает условную пространственную геометрию вокруг компактного объекта.</div>
          <div><strong className="text-foreground">2. Время.</strong> При уменьшении r/rₛ коэффициент dτ/dt падает. У горизонта он стремится к нулю для статического наблюдателя.</div>
          <div><strong className="text-foreground">3. Свет.</strong> Луч отклоняется даже если у фотона нет массы покоя: в ОТО свет движется по нулевым геодезическим искривлённого пространства-времени.</div>
        </div>
      </Panel>
      <OrbitalPrecessionLab />
    </div>
  );
}
