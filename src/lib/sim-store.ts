import { useEffect, useState, useSyncExternalStore } from "react";

export type Quality = "auto" | "low" | "high";
export interface SimParams {
  /** log10 of central mass in solar masses */
  logMass: number;
  spin: number;
  speed: number;
  paused: boolean;
  lensing: boolean;
  grid: boolean;
  quality: Quality;
}

export const DEFAULT_PARAMS: SimParams = {
  logMass: 6.63,
  spin: 0.6,
  speed: 1,
  paused: false,
  lensing: true,
  grid: false,
  quality: "auto",
};

export const MASS_RANGE = { min: 0.5, max: 10 } as const;

let state: SimParams = { ...DEFAULT_PARAMS };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Mutable runtime values written by the renderer every frame (read by polling, never React state). */
export const simClock = { t: 0, pixelRatio: 1, steps: 0, frameMs: 0, ready: false };

export const simStore = {
  get: () => state,
  set(patch: Partial<SimParams>) {
    state = { ...state, ...patch };
    emit();
  },
  reset() {
    state = { ...DEFAULT_PARAMS, quality: state.quality, paused: state.paused };
    simClock.t = 0;
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function useSimParams(): SimParams {
  return useSyncExternalStore(simStore.subscribe, simStore.get, () => DEFAULT_PARAMS);
}

export function useSimClock(hz = 10) {
  const [snap, setSnap] = useState({ ...simClock });
  useEffect(() => {
    const id = window.setInterval(() => setSnap({ ...simClock }), 1000 / hz);
    return () => window.clearInterval(id);
  }, [hz]);
  return snap;
}
