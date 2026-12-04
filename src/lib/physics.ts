// Plain physics helpers (SI units). No React / three imports.
export const G = 6.6743e-11; // m^3 kg^-1 s^-2
export const C = 299_792_458; // m/s
export const M_SUN = 1.98847e30; // kg
export const HBAR = 1.054571817e-34; // J s
export const K_B = 1.380649e-23; // J/K
export const WIEN_B = 2.897771955e-3; // m K
export const YEAR = 365.25 * 86400;

export const schwarzschildRadius = (kg: number) => (2 * G * kg) / (C * C);
export const gravitationalRadius = (kg: number) => (G * kg) / (C * C);
/** Time for light to cross one gravitational radius, GM/c^3 (s). */
export const gravitationalTime = (kg: number) => (G * kg) / C ** 3;

/** Prograde equatorial ISCO radius for a Kerr black hole, in units of r_g (Bardeen et al. 1972). */
export function iscoRadius(spin: number): number {
  const a = Math.min(Math.max(spin, 0), 1);
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  return 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
}
/** Outer event horizon r+ for a Kerr black hole, in units of r_g. */
export const horizonRadius = (spin: number) => 1 + Math.sqrt(1 - Math.min(spin * spin, 1));

export const hawkingTemperature = (kg: number) => (HBAR * C ** 3) / (8 * Math.PI * G * kg * K_B);
/** Evaporation time, photon-only estimate (s). */
export const evaporationTime = (kg: number) => (5120 * Math.PI * G * G * kg ** 3) / (HBAR * C ** 4);
export const wienPeak = (tempK: number) => WIEN_B / tempK;

export const lorentzFactor = (beta: number) => 1 / Math.sqrt(1 - beta * beta);
export const escapeVelocity = (kg: number, r: number) => Math.sqrt((2 * G * kg) / r);
export const circularVelocity = (kg: number, r: number) => Math.sqrt((G * kg) / r);
/** dτ/dt for a static observer at radius r outside a Schwarzschild mass. */
export function staticTimeDilation(kg: number, r: number): number {
  const rs = schwarzschildRadius(kg);
  return r <= rs ? 0 : Math.sqrt(1 - rs / r);
}

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export function formatSci(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return "∞";
  if (n === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(n)));
  if (exp >= -2 && exp < 4) return n.toLocaleString("en-US", { maximumSignificantDigits: digits });
  const mant = n / 10 ** exp;
  const e = String(exp).split("").map((ch) => SUP[ch] ?? ch).join("");
  return `${mant.toFixed(digits - 1)} × 10${e}`;
}
export function formatLength(m: number): string {
  if (m < 1e3) return `${formatSci(m)} m`;
  if (m < 1.496e10) return `${formatSci(m / 1e3)} km`;
  if (m < 9.461e14) return `${formatSci(m / 1.496e11)} AU`;
  return `${formatSci(m / 9.461e15)} ly`;
}
export function formatDuration(s: number): string {
  if (!Number.isFinite(s)) return "∞";
  if (s < 1e-3) return `${formatSci(s * 1e6)} µs`;
  if (s < 1) return `${formatSci(s * 1e3)} ms`;
  if (s < 120) return `${formatSci(s)} s`;
  if (s < 7200) return `${formatSci(s / 60)} min`;
  if (s < 172800) return `${formatSci(s / 3600)} h`;
  if (s < YEAR) return `${formatSci(s / 86400)} d`;
  return `${formatSci(s / YEAR)} yr`;
}
