import { useState } from "react";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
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
        <VisualizationPanel title="Часы и продольный размер" footer="Верхние часы показывают координатное время неподвижного наблюдателя, нижние — собственное время движущегося тела. Пунктир обозначает собственную длину; высота не сокращается.">
          <svg viewBox="0 0 520 390" className="h-[410px] w-full" role="img" aria-label="Сравнение замедления времени и сокращения длины">
            <g transform="translate(120 105)">
              <circle r="65" fill="var(--background)" stroke="var(--primary)" strokeWidth="2" />
              <circle r="4" fill="var(--primary)" />
              <line x1="0" y1="0" x2="0" y2="-44" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" transform={`rotate(${(time * 30) % 360})`} />
              <text x="0" y="91" textAnchor="middle" fill="var(--foreground)" fontSize="13">Неподвижные часы</text>
              <text x="0" y="110" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">{formatDuration(time)}</text>
            </g>
            <g transform="translate(390 105)">
              <circle r="65" fill="var(--background)" stroke="var(--amber)" strokeWidth="2" />
              <circle r="4" fill="var(--amber)" />
              <line x1="0" y1="0" x2="0" y2="-44" stroke="var(--amber)" strokeWidth="3" strokeLinecap="round" transform={`rotate(${(properTime * 30) % 360})`} />
              <text x="0" y="91" textAnchor="middle" fill="var(--foreground)" fontSize="13">Движущиеся часы</text>
              <text x="0" y="110" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">{formatDuration(properTime)}</text>
            </g>
            <g transform="translate(260 305)">
              <rect x={-movingWidth / 2} y="-24" width={movingWidth} height="48" rx="5" fill="var(--primary)" fillOpacity="0.15" stroke="var(--primary)" strokeWidth="2" />
              <rect x="-125" y="-24" width="250" height="48" rx="5" fill="none" stroke="var(--muted-foreground)" strokeDasharray="6 5" />
              <path d={`M${-movingWidth / 2},45 H${movingWidth / 2}`} stroke="var(--primary)" />
              <text x="0" y="66" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">L = {result ? formatSci(result.movingLength) : "—"} м; высота не меняется</text>
              <path d={`M${movingWidth / 2 + 18},0 H${movingWidth / 2 + 65} M${movingWidth / 2 + 52},-8 L${movingWidth / 2 + 65},0 L${movingWidth / 2 + 52},8`} fill="none" stroke="var(--amber)" strokeWidth="2" />
              <text x={movingWidth / 2 + 44} y="-15" textAnchor="middle" fill="var(--amber)" fontSize="12">v</text>
            </g>
          </svg>
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Фактор Лоренца γ" value={result ? formatSci(result.gamma, 5) : "—"} note="Безразмерный коэффициент." />
        <ValueCard label="1 с собственного времени" value={result ? formatSci(result.coordinateTime, 5) : "—"} unit="с" note="Столько пройдёт у неподвижного наблюдателя." />
        <ValueCard label="Полная энергия E" value={result ? formatSci(result.totalEnergy) : "—"} unit="Дж" note="E = γm₀c²." />
        <ValueCard label="Кинетическая энергия K" value={result ? formatSci(result.kineticEnergy) : "—"} unit="Дж" note="K = (γ−1)m₀c²; энергия покоя не входит." />
      </div>
      <FormulaPanel title="Лоренцевы преобразования" formula="γ = 1 / √(1−v²/c²) · Δt = γΔτ · L = L₀/γ">
        v — скорость относительно выбранной инерциальной системы (м/с), Δτ — собственное время, L₀ — собственная длина вдоль движения. Энергия рассчитана для заданной массы покоя; поперечная длина равна исходной. При v → c величины γ и энергия неограниченно растут, поэтому v ≥ c запрещена.
      </FormulaPanel>
    </div>
  );
}
