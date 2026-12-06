import { useCallback, useEffect, useRef, useState } from "react";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { createRandom, firstInterferenceMinimum, fringeSpacing, interferenceIntensity } from "@/lib/experiments";
import { formatSci } from "@/lib/physics";
import { PhysicsScene3D } from "./PhysicsScene3D";

const DEFAULTS = { wavelengthNm: 550, separationUm: 50, widthUm: 10, screenDistance: 1, photonsPerSecond: 120 };
const MAX_PHOTONS = 5000;
const SCREEN_WIDTH = 0.12;
type Hit = { x: number; y: number };

function screenProbability(y: number, wavelength: number, separation: number, width: number, distance: number, observePath: boolean): number {
  if (!observePath) return interferenceIntensity(y, wavelength, separation, width, distance);
  // Which-path information removes the interference cross-term.
  const theta = Math.atan2(y, distance);
  const argument = (Math.PI * width * Math.sin(theta)) / wavelength;
  const sinc = Math.abs(argument) < 1e-12 ? 1 : Math.sin(argument) / argument;
  return sinc ** 2;
}

export function InterferenceLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  const [observePath, setObservePath] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitsRef = useRef<Hit[]>([]);
  const countRef = useRef(0);
  const randomRef = useRef(createRandom(1701));
  const wavelength = params.wavelengthNm * 1e-9;
  const separation = params.separationUm * 1e-6;
  const width = params.widthUm * 1e-6;
  const spacing = fringeSpacing(wavelength, separation, params.screenDistance);
  const resetKey = `${params.wavelengthNm}:${params.separationUm}:${params.widthUm}:${params.screenDistance}:${observePath}`;
  const probabilityAt = useCallback((y: number) => screenProbability(y, wavelength, separation, width, params.screenDistance, observePath), [wavelength, separation, width, params.screenDistance, observePath]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const styles = getComputedStyle(canvas);
    const w = canvas.width;
    const h = canvas.height;
    ctx.globalAlpha = 1;
    ctx.fillStyle = styles.getPropertyValue("--background").trim();
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = styles.getPropertyValue("--primary").trim();
    for (let x = 0; x < w; x += 2) {
      const y = ((x / w) - 0.5) * SCREEN_WIDTH;
      const intensity = probabilityAt(y);
      ctx.globalAlpha = intensity * 0.42;
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.fillStyle = styles.getPropertyValue("--amber").trim();
    ctx.globalAlpha = 0.85;
    const dot = Math.max(1.2, window.devicePixelRatio || 1);
    for (const hit of hitsRef.current) ctx.fillRect(hit.x * w, hit.y * h, dot, dot);
    ctx.globalAlpha = 1;
  }, [probabilityAt]);

  useEffect(() => {
    hitsRef.current = [];
    countRef.current = 0;
    randomRef.current = createRandom(1701);
    setCount(0);
    draw();
  }, [resetKey, resetVersion, draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.round(320 * ratio);
      draw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      carry += dt * params.photonsPerSecond;
      const additions = Math.floor(carry);
      carry -= additions;
      for (let i = 0; i < additions && countRef.current < MAX_PHOTONS; i += 1) {
        for (let attempt = 0; attempt < 80; attempt += 1) {
          const y = (randomRef.current() - 0.5) * SCREEN_WIDTH;
          if (randomRef.current() <= probabilityAt(y)) {
            hitsRef.current.push({ x: y / SCREEN_WIDTH + 0.5, y: randomRef.current() });
            countRef.current += 1;
            break;
          }
        }
      }
      setCount(countRef.current);
      draw();
      if (countRef.current >= MAX_PHOTONS) {
        setRunning(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, params.photonsPerSecond, wavelength, separation, width, params.screenDistance, draw, probabilityAt]);

  const patch = (value: Partial<typeof DEFAULTS>) => setParams((current) => {
    const next = { ...current, ...value };
    next.widthUm = Math.min(next.widthUm, next.separationUm / 2);
    return next;
  });
  const reset = () => { setRunning(false); setResetVersion((value) => value + 1); };
  const toggle = () => {
    if (!running && countRef.current >= MAX_PHOTONS) setResetVersion((value) => value + 1);
    setRunning((value) => !value);
  };

  return (
    <div className="space-y-6 p-6 sm:p-10">
      <PageHeader index="06" title="Собственный эксперимент" kicker="Две щели">
        Настройте двухщелевой опыт, регистрируйте отдельные фотоны и проверьте, как измерение пути меняет распределение попаданий. Картина складывается постепенно из отдельных событий.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Параметры установки">
            <div className="space-y-5">
              <SliderField id="interference-wavelength" label="Длина волны λ" value={params.wavelengthNm} min={380} max={750} step={1} displayValue={`${params.wavelengthNm} нм`} onChange={(wavelengthNm) => patch({ wavelengthNm })} />
              <SliderField id="interference-separation" label="Расстояние между щелями d" value={params.separationUm} min={20} max={200} step={1} displayValue={`${params.separationUm} мкм`} onChange={(separationUm) => patch({ separationUm })} />
              <SliderField id="interference-width" label="Ширина каждой щели b" value={params.widthUm} min={1} max={Math.min(40, params.separationUm / 2)} step={0.5} displayValue={`${params.widthUm} мкм`} onChange={(widthUm) => patch({ widthUm })} hint="Ширина ограничена половиной расстояния d, чтобы щели не перекрывались." />
              <SliderField id="interference-screen" label="Расстояние до экрана L" value={params.screenDistance} min={0.2} max={3} step={0.05} displayValue={`${params.screenDistance.toFixed(2)} м`} onChange={(screenDistance) => patch({ screenDistance })} />
              <SliderField id="interference-rate" label="Темп регистрации" value={params.photonsPerSecond} min={10} max={500} step={10} displayValue={`${params.photonsPerSecond} событий/с`} onChange={(photonsPerSecond) => patch({ photonsPerSecond })} />
            </div>
          </Panel>
          <Panel title="Измерение пути частицы">
            <div className="space-y-3">
              <button type="button" aria-pressed={observePath} onClick={() => { setRunning(false); setObservePath((value) => !value); }} className="w-full rounded-md border border-glass-border bg-primary/10 px-3 py-2.5 text-left text-xs text-foreground transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring">
                {observePath ? "Наблюдение пути: ВКЛ" : "Наблюдение пути: ВЫКЛ"}
                <span className="mt-1 block text-[11px] text-muted-foreground">{observePath ? "Путь известен: интерференционные полосы исчезают." : "Путь не измеряется: амплитуды от двух щелей интерферируют."}</span>
              </button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Переключение очищает экран. При включённом измерении пути интерференционный член исключается из модели.</p>
            </div>
          </Panel>
          <RunControls running={running} onToggle={toggle} onReset={reset} />
        </div>
        <VisualizationPanel title={observePath ? "3D-установка двух щелей · путь измеряется" : "3D-установка двух щелей · интерференция"} footer="Ширина экрана — 0,12 м. Голубой фон — рассчитанное распределение вероятностей; янтарные точки — отдельные события. При измерении пути интерференционный член исключён. Изменение параметров очищает серию.">
          <PhysicsScene3D variant="double-slit" observePath={observePath} height={390} running={running} />
          <div className="mt-4 rounded-lg border border-glass-border bg-background/40 p-2">
            <div className="mb-2 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">Экран регистрации · рассчитанное распределение вероятностей</div>
            <canvas ref={canvasRef} className="h-36 w-full rounded-md" role="img" aria-label={`Интерференционная картина, зарегистрировано ${count} событий`} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 font-mono text-xs text-muted-foreground">
            <span>−60 мм</span><span className="text-foreground">{count} / {MAX_PHOTONS} событий</span><span>+60 мм</span>
          </div>
          {count >= MAX_PHOTONS && <p className="mt-3 text-xs text-live" role="status">Серия завершена. Нажмите «Запустить» для новой серии или «Сбросить».</p>}
        </VisualizationPanel>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ValueCard label="Зарегистрировано" value={String(count)} unit="событий" note="Каждая точка получена выборкой из распределения интенсивности." />
        <ValueCard label="Ширина полосы Δy" value={formatSci(spacing)} unit="м" note={`${formatSci(spacing * 1000)} мм между соседними максимумами.`} />
        <ValueCard label="Первый минимум θ₁" value={formatSci(firstInterferenceMinimum(wavelength, separation) * 180 / Math.PI)} unit="°" note="Точное значение arcsin(λ/d)." />
        <ValueCard label="Ширина центрального максимума" value={formatSci(2 * spacing)} unit="м" note="Расстояние между первыми тёмными полосами в параксиальном приближении." />
      </div>
      <ExperimentGuide title="Откуда берётся интерференционная картина?" reference="Сравниваем волны, прошедшие по двум путям, в точке наблюдения на экране." observe="Перемещайте экран или меняйте разность хода: яркие максимумы возникают при согласованных фазах, минимумы — при противофазе." mechanism="Амплитуды вероятностей складываются до вычисления вероятности. Поэтому фаза и разность хода меняют распределение попаданий." limits="Визуальная модель показывает идеализированную установку; реальные источники, детекторы и окружение могут влиять на когерентность." />
      <FormulaPanel title="Дифракция и интерференция" formula={observePath ? "I(y) ∝ sinc²(πb sinθ/λ)" : "I(y) = I₀ cos²(πd sinθ/λ) · sinc²(πb sinθ/λ)"}>
        θ = arctan(y/L), sinc(x) = sin(x)/x, λ — длина волны, d — расстояние между центрами щелей, b — ширина щели, L — расстояние до экрана. Без измерения пути присутствует множитель cos²; при регистрации пути он исчезает, остаётся однощелевая огибающая. Для малых углов Δy = λL/d. Это идеализированная модель когерентного источника и дальней зоны.
      </FormulaPanel>
    </div>
  );
}
