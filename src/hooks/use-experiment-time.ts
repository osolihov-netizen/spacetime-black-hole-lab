import { useCallback, useEffect, useState } from "react";

/** Animation clock for SVG experiments. Time is measured in simulated seconds. */
export function useExperimentTime(running: boolean, simulatedSecondsPerRealSecond: number, resetKey: string) {
  const [time, setTime] = useState(0);

  useEffect(() => setTime(0), [resetKey]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    let remainder = 0;
    const tick = (now: number) => {
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      remainder += elapsed;
      if (remainder >= 1 / 30) {
        const advance = remainder * simulatedSecondsPerRealSecond;
        remainder = 0;
        setTime((value) => value + advance);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, simulatedSecondsPerRealSecond]);

  const reset = useCallback(() => setTime(0), []);
  return { time, reset };
}
