import { C, G, HBAR } from "@/lib/physics";

export interface OrbitState {
  period: number;
  eccentricAnomaly: number;
  relativeX: number;
  relativeY: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be finite and positive`);
}

export function newtonianForce(m1: number, m2: number, distance: number): number {
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  assertPositive(distance, "distance");
  return (G * m1 * m2) / distance ** 2;
}

export function orbitalPeriod(semiMajorAxis: number, m1: number, m2: number): number {
  assertPositive(semiMajorAxis, "semiMajorAxis");
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  return 2 * Math.PI * Math.sqrt(semiMajorAxis ** 3 / (G * (m1 + m2)));
}

export function circularOrbitSpeed(m1: number, m2: number, distance: number): number {
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  assertPositive(distance, "distance");
  return Math.sqrt((G * (m1 + m2)) / distance);
}

/** Solve Kepler's equation M = E - e sin(E) for an elliptical orbit. */
export function solveKepler(meanAnomaly: number, eccentricity: number): number {
  if (eccentricity < 0 || eccentricity >= 1) throw new RangeError("eccentricity must be in [0, 1)");
  const M = Math.atan2(Math.sin(meanAnomaly), Math.cos(meanAnomaly));
  let E = eccentricity < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let i = 0; i < 16; i += 1) {
    const next = E - (E - eccentricity * Math.sin(E) - M) / (1 - eccentricity * Math.cos(E));
    if (Math.abs(next - E) < 1e-12) return next;
    E = next;
  }
  return E;
}

/** Exact Newtonian two-body positions around the barycentre. */
export function orbitState(time: number, semiMajorAxis: number, eccentricity: number, m1: number, m2: number): OrbitState {
  const period = orbitalPeriod(semiMajorAxis, m1, m2);
  const E = solveKepler((2 * Math.PI * time) / period, eccentricity);
  const relativeX = semiMajorAxis * (Math.cos(E) - eccentricity);
  const relativeY = semiMajorAxis * Math.sqrt(1 - eccentricity ** 2) * Math.sin(E);
  const totalMass = m1 + m2;
  return {
    period,
    eccentricAnomaly: E,
    relativeX,
    relativeY,
    x1: (-m2 / totalMass) * relativeX,
    y1: (-m2 / totalMass) * relativeY,
    x2: (m1 / totalMass) * relativeX,
    y2: (m1 / totalMass) * relativeY,
  };
}

/** Attractive Casimir pressure between ideal parallel conducting plates at T=0. */
export function casimirPressure(distance: number): number {
  assertPositive(distance, "distance");
  return -(Math.PI ** 2 * HBAR * C) / (240 * distance ** 4);
}

export function casimirForce(distance: number, area: number): number {
  assertPositive(area, "area");
  return casimirPressure(distance) * area;
}

/** Casimir energy per unit area relative to infinitely separated plates. */
export function casimirEnergyPerArea(distance: number): number {
  assertPositive(distance, "distance");
  return -(Math.PI ** 2 * HBAR * C) / (720 * distance ** 3);
}

export interface RelativityState {
  beta: number;
  gamma: number;
  coordinateTime: number;
  movingLength: number;
  totalEnergy: number;
  kineticEnergy: number;
}

export function relativityState(beta: number, restLength: number, restMass: number, properTime = 1): RelativityState {
  if (!Number.isFinite(beta) || beta < 0 || beta >= 1) throw new RangeError("beta must be in [0, 1)");
  assertPositive(restLength, "restLength");
  assertPositive(restMass, "restMass");
  assertPositive(properTime, "properTime");
  const gamma = 1 / Math.sqrt(1 - beta ** 2);
  return {
    beta,
    gamma,
    coordinateTime: properTime * gamma,
    movingLength: restLength / gamma,
    totalEnergy: gamma * restMass * C ** 2,
    kineticEnergy: (gamma - 1) * restMass * C ** 2,
  };
}

export function fringeSpacing(wavelength: number, slitSeparation: number, screenDistance: number): number {
  assertPositive(wavelength, "wavelength");
  assertPositive(slitSeparation, "slitSeparation");
  assertPositive(screenDistance, "screenDistance");
  return (wavelength * screenDistance) / slitSeparation;
}

/** Far-field double-slit intensity with a single-slit diffraction envelope, normalized to 1. */
export function interferenceIntensity(y: number, wavelength: number, slitSeparation: number, slitWidth: number, screenDistance: number): number {
  assertPositive(wavelength, "wavelength");
  assertPositive(slitSeparation, "slitSeparation");
  if (!Number.isFinite(slitWidth) || slitWidth < 0) throw new RangeError("slitWidth must be finite and non-negative");
  assertPositive(screenDistance, "screenDistance");
  const theta = Math.atan2(y, screenDistance);
  const phase = (Math.PI * slitSeparation * Math.sin(theta)) / wavelength;
  const envelopeArg = (Math.PI * slitWidth * Math.sin(theta)) / wavelength;
  const sinc = Math.abs(envelopeArg) < 1e-12 ? 1 : Math.sin(envelopeArg) / envelopeArg;
  return Math.cos(phase) ** 2 * sinc ** 2;
}

export function firstInterferenceMinimum(wavelength: number, slitSeparation: number): number {
  assertPositive(wavelength, "wavelength");
  assertPositive(slitSeparation, "slitSeparation");
  const ratio = wavelength / slitSeparation;
  return ratio <= 1 ? Math.asin(ratio) : Number.NaN;
}

/** Deterministic PRNG so resetting an experiment reproduces its initial conditions. */
export function createRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


/** Weak-field light deflection by a non-rotating mass: alpha ≈ 4GM/(b c²), radians. */
export function schwarzschildLightDeflection(mass: number, impactParameter: number): number {
  assertPositive(mass, "mass");
  assertPositive(impactParameter, "impactParameter");
  return (4 * G * mass) / (impactParameter * C ** 2);
}


/** Leading Schwarzschild perihelion advance per orbit, in radians (weak-field limit). */
export function schwarzschildPerihelionAdvance(mass: number, semiMajorAxis: number, eccentricity: number): number {
  assertPositive(mass, "mass");
  assertPositive(semiMajorAxis, "semiMajorAxis");
  if (!Number.isFinite(eccentricity) || eccentricity < 0 || eccentricity >= 1) {
    throw new RangeError("eccentricity must be finite and in [0, 1)");
  }
  return (6 * Math.PI * G * mass) / (semiMajorAxis * C ** 2 * (1 - eccentricity ** 2));
}


/** Peters inspiral time for a circular binary, leading quadrupole approximation (seconds). */
export function circularBinaryInspiralTime(m1: number, m2: number, separation: number): number {
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  assertPositive(separation, "separation");
  return (5 * C ** 5 * separation ** 4) / (256 * G ** 3 * m1 * m2 * (m1 + m2));
}

/** Circular-orbit gravitational-wave frequency is twice the orbital frequency (Hz). */
export function circularBinaryWaveFrequency(m1: number, m2: number, separation: number): number {
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  assertPositive(separation, "separation");
  const orbitalFrequency = Math.sqrt((G * (m1 + m2)) / separation ** 3) / (2 * Math.PI);
  return 2 * orbitalFrequency;
}

/** Separation at a fraction of the leading-order circular inspiral time. */
export function circularBinarySeparationAtProgress(initial: number, contact: number, progress: number): number {
  assertPositive(initial, "initial");
  assertPositive(contact, "contact");
  if (contact >= initial) throw new RangeError("contact must be smaller than initial separation");
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) throw new RangeError("progress must be in [0, 1]");
  return (initial ** 4 - progress * (initial ** 4 - contact ** 4)) ** 0.25;
}


/** Newtonian tidal acceleration difference across a star's diameter, leading-order estimate (m/s²). */
export function tidalAccelerationAcrossStar(blackHoleMass: number, starRadius: number, distance: number): number {
  assertPositive(blackHoleMass, "blackHoleMass");
  assertPositive(starRadius, "starRadius");
  assertPositive(distance, "distance");
  return (2 * G * blackHoleMass * starRadius) / distance ** 3;
}

/** Approximate tidal-disruption radius: R_star (M_BH / M_star)^(1/3), in metres. */
export function tidalDisruptionRadius(blackHoleMass: number, starMass: number, starRadius: number): number {
  assertPositive(blackHoleMass, "blackHoleMass");
  assertPositive(starMass, "starMass");
  assertPositive(starRadius, "starRadius");
  return starRadius * Math.cbrt(blackHoleMass / starMass);
}

/** Ratio of tidal acceleration across the star to its surface self-gravity. */
export function tidalToSelfGravityRatio(blackHoleMass: number, starMass: number, starRadius: number, distance: number): number {
  assertPositive(starMass, "starMass");
  const tidal = tidalAccelerationAcrossStar(blackHoleMass, starRadius, distance);
  const selfGravity = (G * starMass) / starRadius ** 2;
  return tidal / selfGravity;
}


/** Approximate main-sequence stellar radius in solar radii from mass in solar masses. */
export function mainSequenceRadiusSolar(massSolar: number): number {
  assertPositive(massSolar, "massSolar");
  return massSolar ** 0.8;
}

/** Relative speed for a radial, initially-resting Newtonian two-body fall from r0 to r. */
export function radialCollisionSpeed(m1: number, m2: number, initialDistance: number, distance: number): number {
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  assertPositive(initialDistance, "initialDistance");
  assertPositive(distance, "distance");
  if (distance > initialDistance) throw new RangeError("distance cannot exceed initialDistance");
  return Math.sqrt(2 * G * (m1 + m2) * (1 / distance - 1 / initialDistance));
}

/** Newtonian relative kinetic energy for the two-body radial collision. */
export function radialCollisionKineticEnergy(m1: number, m2: number, speed: number): number {
  assertPositive(m1, "m1");
  assertPositive(m2, "m2");
  if (!Number.isFinite(speed) || speed < 0) throw new RangeError("speed must be finite and non-negative");
  const reducedMass = (m1 * m2) / (m1 + m2);
  return 0.5 * reducedMass * speed ** 2;
}
