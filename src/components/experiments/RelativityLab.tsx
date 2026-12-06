import { useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { PhysicsScene3D } from "./PhysicsScene3D";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { useExperimentTime } from "@/hooks/use-experiment-time";
import { relativityState } from "@/lib/experiments";
import { C, formatDuration, formatSci } from "@/lib/physics";

const DEFAULTS = { speedText: "200000", restLength: 100, restMass: 1000 };

export function RelativityLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(true);
  const speedKms = Number(params.speedText);
  const valid = params.speedText.trim() !== "" && Number.isFinite(speedKms) && speedKms >= 0 && speedKms < C / 1000;
  const beta = valid ? (speedKms * 1000) / C : 0;
  const result = valid ? relativityState(beta, params.restLength, params.restMass) : null;
  const { time, reset } = useExperimentTime(running && valid, 1, `${beta}:${params.restLength}:${params.restMass}`);
  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => ({ ...current, ...value }));
  const resetAll = () => { setParams(DEFAULTS); setRunning(false); reset(); };
  const movingWidth = result ? 250 / result.gamma : 250;
  const properTime = result ? time / result.gamma : 0;

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="05" title="Теория относительности" kicker="Движение и время">
        Задайте скорость тела и сравните показания неподвижных и движущихся часов. Длина сокращается только вдоль направления движения; поперечный размер остаётся неизменным.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры тела">
            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="relativity-speed" className="label-caps">Скорость v, км/с</label>
                <input id="relativity-speed" type="number" inputMode="decimal" min="0" max="299792.458" step="100" value={params.speedText} onChange={(event) => patch({ speedText: event.target.value })} aria-invalid={!valid} aria-describedby="speed-error" className="h-10 w-full rounded-md border border-glass-border bg-background/40 px-3 font-mono text-sm text-foreground outline-none focus:border-primary" />
                <p id="speed-error" className={`text-[11px] leading-relaxed ${valid ? "text-muted-foreground" : "text-destructive"}`}>
                  {valid ? `${formatSci(beta, 5)} c · значение строго меньше c` : "Допустимо: 0 ≤ v < 299 792,458 км/с. При v ≥ c формулы неприменимы."}
                </p>
              </div>
              <SliderField id="relativity-beta" label="Скорость в долях c" value={beta} min={0} max={0.999999} step={0.000001} displayValue={`${(beta * 100).toFixed(4)}% c`} onChange={(nextBeta) => patch({ speedText: ((nextBeta * C) / 1000).toFixed(3) })} />
              <SliderField id="relativity-length" label="Собственная длина L₀" value={params.restLength} min={1} max={1000} step={1} displayValue={`${params.restLength} м`} onChange={(restLength) => patch({ restLength })} />
              <SliderField id="relativity-mass" label="Масса покоя m₀" value={params.restMass} min={1} max={10000} step={1} displayValue={`${formatSci(params.restMass)} кг`} onChange={(restMass) => patch({ restMass })} />
            </div>
          </Panel>
          <RunControls running={running && valid} disabled={!valid} onToggle={() => setRunning((value) => !value)} onReset={resetAll} />
        </div>
        <VisualizationPanel title="Часы и продольный размер" footer="Корабль движется сквозь звёздное поле; при увеличении β усиливается визуальный эффект скоростного пролёта. Фактор Лоренца, замедление времени, сокращение длины и энергия рассчитываются по формулам СТО.">
          <PhysicsScene3D variant="relativity" beta={beta} running={running && valid} />
        </VisualizationPanel>
      </div>
      <Panel title="Сравнение двух систем отсчёта — один и тот же эксперимент">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-sky-400/30 bg-sky-400/5 p-4">
            <div className="label-caps text-sky-300">Наблюдатель A · лаборатория</div>
            <div className="mt-2 text-sm text-muted-foreground">Часы покоятся относительно лаборатории. Это выбранная система отсчёта, а не абсолютный покой Вселенной.</div>
            <div className="mt-3 font-mono text-2xl text-foreground">{time.toFixed(2)} с</div>
            <div className="text-xs text-muted-foreground">Время лабораторных часов</div>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-4">
            <div className="label-caps text-amber-300">Наблюдатель B · корабль</div>
            <div className="mt-2 text-sm text-muted-foreground">Часы движутся мимо лаборатории со скоростью {formatSci(beta * 100, 4)}% скорости света.</div>
            <div className="mt-3 font-mono text-2xl text-foreground">{properTime.toFixed(2)} с</div>
            <div className="text-xs text-muted-foreground">Собственное время на корабле</div>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Сравнение делается между одними и теми же событиями в выбранной системе A. За {time.toFixed(2)} с лабораторного времени часы корабля накопили {properTime.toFixed(2)} с. Разница составляет {(time - properTime).toFixed(2)} с. Если изменить систему отсчёта, координатные описания изменятся; измеренное собственное время вдоль каждой траектории остаётся физически определённым.</p>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Фактор Лоренца γ" value={result ? formatSci(result.gamma, 5) : "—"} note="Безразмерный коэффициент." />
        <ValueCard label="1 с собственного времени" value={result ? formatSci(result.coordinateTime, 5) : "—"} unit="с" note="Столько пройдёт у неподвижного наблюдателя." />
        <ValueCard label="Полная энергия E" value={result ? formatSci(result.totalEnergy) : "—"} unit="Дж" note="E = γm₀c²." />
        <ValueCard label="Кинетическая энергия K" value={result ? formatSci(result.kineticEnergy) : "—"} unit="Дж" note="K = (γ−1)m₀c²; энергия покоя не входит." />
      </div>
      <ExperimentGuide title="Относительно чего замедляется время?" reference="Сравниваем две системы отсчёта: A — лаборатория, где часы покоятся; B — корабль, движущийся мимо лаборатории со скоростью v. Сравниваем часы после встречи и синхронизации по процедуре Эйнштейна." observe="При росте v/c фактор γ растёт. За один и тот же интервал лабораторного времени движущиеся часы между встречами накапливают меньше собственного времени; сокращение длины измеряется лабораторией вдоль движения." mechanism="Пространство и время связаны преобразованиями Лоренца. Скорость света одинакова для инерциальных наблюдателей, поэтому координаты событий и интервалы времени преобразуются не по формулам Галилея." limits="Одна система не является абсолютно неподвижной. Для сравнения часов, которые разошлись и снова встретились, нужно учитывать траектории и этапы разгона/разворота; простая формула здесь описывает равномерное движение между событиями." />
      <FormulaPanel title="Лоренцевы преобразования" formula="γ = 1 / √(1−v²/c²) · Δt = γΔτ · L = L₀/γ">
        v — скорость относительно выбранной инерциальной системы (м/с), Δτ — собственное время, L₀ — собственная длина вдоль движения. Энергия рассчитана для заданной массы покоя; поперечная длина равна исходной. При v → c величины γ и энергия неограниченно растут, поэтому v ≥ c запрещена.
      </FormulaPanel>
    </div>
  );
}
