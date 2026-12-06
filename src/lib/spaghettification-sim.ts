/**
 * Particle model of a star being torn apart by a supermassive black hole.
 *
 * The star is a ball of test particles held together by a softened
 * self-gravity pull toward its own centre of mass. The black hole pulls every
 * particle with Newtonian gravity. Where the tidal stretch exceeds the star's
 * own pull, particles leave the ball and form a stream: nothing about the
 * stretching is animated by hand.
 *
 * All output lengths are in units of the tidal radius r_t, with the black hole
 * at the origin and the orbit in the xy plane. The whole run is computed up
 * front, so the viewer can scrub or replay it at any time.
 */

export interface SpaghettificationParams {
  /** Black hole mass divided by star mass (a scaled-down model value). */
  massRatio: number;
  /** Penetration factor β = r_t / r_periapsis. Above 1 the star is disrupted. */
  beta: number;
  /** Capture radius divided by r_t. At 1 or more the star falls in whole. */
  horizonFraction: number;
  particleCount?: number;
  frames?: number;
  seed?: number;
}

export interface SpaghettificationResult {
  particleCount: number;
  frames: number;
  /** frames × particleCount × 3, in units of r_t. Captured particles sit at the origin. */
  positions: Float32Array;
  /** frames × 4: core x, y, z (units of r_t) and the bound fraction 0..1. */
  core: Float32Array;
  /** Point-mass orbit of the star's centre, xyz triples in units of r_t. */
  path: Float32Array;
  starRadius: number;
  horizonRadius: number;
  periapsis: number;
  beta: number;
}

const R0 = 16;
const MU_STAR = 300;
const SOFT_SELF = 4;
const SOFT_HOLE = 3;
const MAX_STEPS = 60000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulateSpaghettification(params: SpaghettificationParams): SpaghettificationResult {
  const N = params.particleCount ?? 1800;
  const targetFrames = params.frames ?? 320;
  const beta = Math.min(3, Math.max(0.2, params.beta));
  const ratio = Math.min(1000, Math.max(20, params.massRatio));
  const horizonFraction = Math.min(1.3, Math.max(0.12, params.horizonFraction));
  const rand = mulberry32(params.seed ?? 20190925);

  const muHole = ratio * MU_STAR;
  const rt = R0 * Math.cbrt(ratio);
  const q = rt / beta;
  const rs = horizonFraction * rt;
  const r0 = Math.max(340, 2.6 * rt, 2.4 * q);
  const tPeri = Math.sqrt((q * q * q) / muHole);
  const dt = tPeri * 0.004;
  const dragPerStep = 0.07 * (dt / tPeri);

  // Parabolic approach: the star starts at (-r0, 0, 0) and swings past the hole.
  const angularMomentum = Math.sqrt(2 * muHole * q);
  const vTangential = angularMomentum / r0;
  const vEscape = Math.sqrt((2 * muHole) / r0);
  const vRadial = Math.sqrt(Math.max(0, vEscape * vEscape - vTangential * vTangential));

  // Point-mass orbit of the centre: gives the path line and the run length.
  const pathPoints: number[] = [];
  let cx = -r0, cy = 0, cvx = vRadial, cvy = vTangential;
  let steps = 0;
  let passedPeriapsis = false;
  let closest = Infinity;
  const pathEvery = 12;
  while (steps < MAX_STEPS) {
    const r2 = cx * cx + cy * cy;
    const r = Math.sqrt(r2);
    if (r < closest) closest = r;
    if (r > closest * 1.3 && closest < q * 1.5) passedPeriapsis = true;
    if (steps % pathEvery === 0) pathPoints.push(cx / rt, cy / rt, 0);
    if (passedPeriapsis && r > r0 * 1.02) break;
    const inv = muHole / (r2 * r);
    cvx -= cx * inv * dt; cvy -= cy * inv * dt;
    cx += cvx * dt; cy += cvy * dt;
    steps++;
  }
  const totalSteps = Math.min(MAX_STEPS, Math.ceil(steps * 1.18));
  const stepsPerFrame = Math.max(1, Math.ceil(totalSteps / targetFrames));
  const frames = Math.floor(totalSteps / stepsPerFrame) + 1;

  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const alive = new Uint8Array(N);
  const core = { x: -r0, y: 0, z: 0, vx: vRadial, vy: vTangential, vz: 0 };
  for (let i = 0; i < N; i++) {
    const u = rand(), v = rand() * 2 - 1, phi = rand() * Math.PI * 2;
    const radius = R0 * Math.sqrt(u);
    const s = Math.sqrt(1 - v * v);
    px[i] = core.x + radius * s * Math.cos(phi);
    py[i] = core.y + radius * s * Math.sin(phi);
    pz[i] = core.z + radius * v;
    vx[i] = core.vx; vy[i] = core.vy; vz[i] = 0;
    alive[i] = 1;
  }

  const positions = new Float32Array(frames * N * 3);
  const coreOut = new Float32Array(frames * 4);
  let bound = 1;
  const coreLimit2 = (R0 * 2.6) * (R0 * 2.6);

  const updateCore = () => {
    let sx = 0, sy = 0, sz = 0, svx = 0, svy = 0, svz = 0, n = 0;
    for (let i = 0; i < N; i++) {
      if (!alive[i]) continue;
      const dx = px[i]! - core.x, dy = py[i]! - core.y, dz = pz[i]! - core.z;
      if (dx * dx + dy * dy + dz * dz < coreLimit2) {
        sx += px[i]!; sy += py[i]!; sz += pz[i]!;
        svx += vx[i]!; svy += vy[i]!; svz += vz[i]!;
        n++;
      }
    }
    if (n >= 30) {
      core.x = sx / n; core.y = sy / n; core.z = sz / n;
      core.vx = svx / n; core.vy = svy / n; core.vz = svz / n;
      bound = n / N;
    } else {
      bound = 0;
    }
  };

  const record = (frame: number) => {
    const base = frame * N * 3;
    for (let i = 0; i < N; i++) {
      const o = base + i * 3;
      if (alive[i]) {
        positions[o] = px[i]! / rt; positions[o + 1] = py[i]! / rt; positions[o + 2] = pz[i]! / rt;
      }
    }
    coreOut[frame * 4] = core.x / rt;
    coreOut[frame * 4 + 1] = core.y / rt;
    coreOut[frame * 4 + 2] = core.z / rt;
    coreOut[frame * 4 + 3] = bound;
  };

  record(0);
  let frame = 1;
  const dragRadius2 = q * q * 3.2;
  const rs2 = rs * rs;
  for (let step = 1; step <= totalSteps; step++) {
    if (step % 10 === 1) updateCore();
    core.x += core.vx * dt; core.y += core.vy * dt; core.z += core.vz * dt;
    for (let i = 0; i < N; i++) {
      if (!alive[i]) continue;
      const x = px[i]!, y = py[i]!, z = pz[i]!;
      const r2 = x * x + y * y + z * z;
      if (r2 < rs2) { alive[i] = 0; continue; }
      const e = r2 + SOFT_HOLE * SOFT_HOLE;
      const inv = muHole / (e * Math.sqrt(e));
      let ax = -x * inv, ay = -y * inv, az = -z * inv;
      if (bound > 0) {
        const dx = core.x - x, dy = core.y - y, dz = core.z - z;
        const d2 = dx * dx + dy * dy + dz * dz + SOFT_SELF * SOFT_SELF;
        const g = (MU_STAR * bound) / (d2 * Math.sqrt(d2));
        ax += dx * g; ay += dy * g; az += dz * g;
      }
      let nvx = vx[i]! + ax * dt, nvy = vy[i]! + ay * dt, nvz = vz[i]! + az * dt;
      if (r2 < dragRadius2) {
        const k = 1 - dragPerStep;
        nvx *= k; nvy *= k; nvz *= k;
      }
      vx[i] = nvx; vy[i] = nvy; vz[i] = nvz;
      px[i] = x + nvx * dt; py[i] = y + nvy * dt; pz[i] = z + nvz * dt;
    }
    if (step % stepsPerFrame === 0 && frame < frames) { record(frame); frame++; }
  }
  while (frame < frames) { record(frame); frame++; }

  return {
    particleCount: N,
    frames,
    positions,
    core: coreOut,
    path: new Float32Array(pathPoints),
    starRadius: R0 / rt,
    horizonRadius: rs / rt,
    periapsis: q / rt,
    beta,
  };
}

/** Bound fraction of the star at a scene progress between 0 and 1. */
export function boundFractionAt(result: SpaghettificationResult, progress: number): number {
  const index = Math.min(result.frames - 1, Math.max(0, Math.round(progress * (result.frames - 1))));
  return result.core[index * 4 + 3] ?? 0;
}
