import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { FormulaPanel, RunControls, SliderField, ValueCard, VisualizationPanel } from "@/components/lab/ExperimentUI";
import { createRandom, firstInterferenceMinimum, fringeSpacing, interferenceIntensity } from "@/lib/experiments";
import { formatSci } from "@/lib/physics";

const DEFAULTS = { wavelengthNm: 550, separationUm: 50, widthUm: 10, screenDistance: 1, photonsPerSecond: 120 };
const MAX_PHOTONS = 5000;
const SCREEN_WIDTH = 0.12;
type Hit = { x: number; y: number };

export function InterferenceLab() {
  const [params, setParams] = useState(DEFAULTS);
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  const [resetVersion, setResetVersion] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitsRef = useRef<Hit[]>([]);
  const countRef = useRef(0);
  const randomRef = useRef(createRandom(1701));
  const wavelength = params.wavelengthNm * 1e-9;
  const separation = params.separationUm * 1e-6;
  const width = params.widthUm * 1e-6;
  const spacing = fringeSpacing(wavelength, separation, params.screenDistance);
  const resetKey = `${params.wavelengthNm}:${params.separationUm}:${params.widthUm}:${params.screenDistance}`;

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
      const intensity = interferenceIntensity(y, wavelength, separation, width, params.screenDistance);
      ctx.globalAlpha = intensity * 0.42;
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.fillStyle = styles.getPropertyValue("--amber").trim();
    ctx.globalAlpha = 0.85;
    const dot = Math.max(1.2, window.devicePixelRatio || 1);
    for (const hit of hitsRef.current) ctx.fillRect(hit.x * w, hit.y * h, dot, dot);
    ctx.globalAlpha = 1;
  }, [wavelength, separation, width, params.screenDistance]);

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
          if (randomRef.current() <= interferenceIntensity(y, wavelength, separation, width, params.screenDistance)) {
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
  }, [running, params.photonsPerSecond, wavelength, separation, width, params.screenDistance, draw]);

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
        Настройте интерференционный опыт и запускайте регистрацию отдельных событий. Точки появляются случайно с вероятностью, пропорциональной рассчитанной интенсивности, поэтому картина возникает из статистики, а не рисуется заранее.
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
          <RunControls running={running} onToggle={toggle} onReset={reset} />
        </div>
        <VisualizationPanel title="Экран регистрации" footer="Ширина экрана — 0,12 м. Голубой фон — аналитическая нормированная интенсивность; янтарные точки — независимо сгенерированные события. Изменение физических параметров очищает серию, чтобы не смешивать разные распределения.">
          <canvas ref={canvasRef} className="h-80 w-full rounded-lg border border-glass-border" role="img" aria-label={`Интерференционная картина, зарегистрировано ${count} событий`} />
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
      <FormulaPanel title="Дифракция и интерференция" formula="I(y) = I₀ cos²(πd sinθ/λ) · sinc²(πb sinθ/λ)">
        θ = arctan(y/L), sinc(x) = sin(x)/x, λ — длина волны (м), d — расстояние между центрами щелей (м), b — ширина щели (м), L — расстояние до экрана (м). Для малых углов Δy = λL/d. Модель учитывает дальнюю зону и однощелевую огибающую, но не поляризацию и когерентность реального источника.
      </FormulaPanel>
    </div>
  );
}
