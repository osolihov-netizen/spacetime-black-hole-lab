import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { simulateSpaghettification, type SpaghettificationResult } from "@/lib/spaghettification-sim";

const PARTICLES = 1800;
/** World units per tidal radius: the dashed ring around the hole always has this radius. */
const SCALE = 3;
const POINT_SIZE = 0.085;

type Phase = "approach" | "stretch" | "debris" | "swallowed";

const PHASE_TEXT: Record<Phase, string> = {
  approach: "Подлёт: звезда цела",
  stretch: "Спагеттификация: звезду вытягивает в нить",
  debris: "Поток обломков вокруг чёрной дыры",
  swallowed: "Горизонт шире rₜ: звезда падает целиком",
};

const PHASE_COLOR: Record<Phase, string> = {
  approach: "#ffe2a0",
  stretch: "#ff8f45",
  debris: "#8fd3ff",
  swallowed: "#c9a7ff",
};

type SceneApi = { applySim: (result: SpaghettificationResult) => void };

type Props = {
  /** Position in the run, 0 to 1. The parent owns the clock. */
  progress: number;
  running: boolean;
  /** Penetration factor β = rₜ / r_periapsis. */
  beta: number;
  /** Black hole mass divided by star mass, in the scaled-down model. */
  massRatio: number;
  /** Capture radius divided by rₜ. */
  horizonFraction: number;
  height?: number;
};

function makeGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,170,100,0.9)");
    gradient.addColorStop(0.35, "rgba(255,120,50,0.25)");
    gradient.addColorStop(1, "rgba(255,120,50,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const VERTEX = `
  uniform vec3 uCore;
  uniform float uRt;
  uniform float uStarR;
  uniform float uHorizon;
  uniform float uPx;
  varying vec3 vColor;
  varying float vVisible;
  void main() {
    float r = length(position);
    float dc = length(position - uCore);
    float stretch = clamp((dc - uStarR) / (uStarR * 3.0), 0.0, 1.0);
    float heat = clamp((uRt * 0.9 - r) / (uRt * 0.9), 0.0, 1.0);
    vec3 starColor = vec3(1.0, 0.886, 0.627);
    vec3 emberColor = vec3(1.0, 0.56, 0.27);
    vec3 iceColor = vec3(0.56, 0.83, 1.0);
    vColor = mix(mix(starColor, emberColor, stretch), iceColor, heat * heat);
    vVisible = r < uHorizon * 1.02 ? 0.0 : 1.0;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = uPx / max(0.1, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = `
  varying vec3 vColor;
  varying float vVisible;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vVisible < 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * a * 1.15, a * 0.9);
  }
`;

export function SpaghettificationScene3D({ progress, running, beta, massRatio, horizonFraction, height = 520 }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ progress, running });
  live.current = { progress, running };
  const api = useRef<SceneApi | null>(null);
  const [phase, setPhase] = useState<Phase>("approach");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x030711, 1);
    const width = Math.max(1, root.clientWidth);
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";
    root.appendChild(renderer.domElement);

    const fov = 40;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 300);
    // The orbit lies in the group's xy plane; tilting the group shows it in perspective.
    const world = new THREE.Group();
    world.rotation.x = -1.05;
    scene.add(world);

    // Background stars.
    const starCount = 520;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = Math.random() * 2 - 1, phi = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), radius = 90 + Math.random() * 20;
      starPositions[i * 3] = radius * s * Math.cos(phi);
      starPositions[i * 3 + 1] = radius * u;
      starPositions[i * 3 + 2] = radius * s * Math.sin(phi);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starField = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xbcd8ff, size: 0.35, transparent: true, opacity: 0.55, depthWrite: false }));
    scene.add(starField);

    // Black hole: dark disc, thin ring and a warm glow.
    const glowTexture = makeGlowTexture();
    const holeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    const hole = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), holeMaterial);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.14, 0.035, 8, 128),
      new THREE.MeshBasicMaterial({ color: 0xffd9a8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    world.add(hole, ring, glow);

    // Dashed ring at the tidal radius.
    const ringPoints: THREE.Vector3[] = [];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      ringPoints.push(new THREE.Vector3(Math.cos(a) * SCALE, Math.sin(a) * SCALE, 0));
    }
    const tidalLine = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(ringPoints),
      new THREE.LineDashedMaterial({ color: 0x8fa3c4, transparent: true, opacity: 0.45, dashSize: 0.16, gapSize: 0.14 }),
    );
    tidalLine.computeLineDistances();
    world.add(tidalLine);

    // Path of the star's centre as a point mass.
    const pathLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x67d9ff, transparent: true, opacity: 0.22 }));
    world.add(pathLine);

    // The star's particles.
    const positionArray = new Float32Array(PARTICLES * 3);
    const particleGeometry = new THREE.BufferGeometry();
    const positionAttribute = new THREE.BufferAttribute(positionArray, 3);
    positionAttribute.setUsage(THREE.DynamicDrawUsage);
    particleGeometry.setAttribute("position", positionAttribute);
    const uniforms = {
      uCore: { value: new THREE.Vector3() },
      uRt: { value: SCALE },
      uStarR: { value: 0.5 },
      uHorizon: { value: 0.4 },
      uPx: { value: 100 },
    };
    const particleMaterial = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    world.add(particles);

    const updatePointScale = () => {
      uniforms.uPx.value = (POINT_SIZE * renderer.domElement.height) / (2 * Math.tan((fov * Math.PI) / 360));
    };
    updatePointScale();

    let sim: SpaghettificationResult | null = null;
    let lastFrame = -1;
    let lastPhase: Phase = "approach";

    const update = (force: boolean) => {
      if (!sim) return;
      const clamped = Math.min(1, Math.max(0, live.current.progress));
      const f = clamped * (sim.frames - 1);
      if (!force && f === lastFrame) return;
      lastFrame = f;
      const i0 = Math.floor(f);
      const i1 = Math.min(sim.frames - 1, i0 + 1);
      const t = f - i0;
      const count = sim.particleCount;
      const b0 = i0 * count * 3, b1 = i1 * count * 3;
      for (let k = 0; k < count * 3; k++) {
        const a = sim.positions[b0 + k]!, b = sim.positions[b1 + k]!;
        positionArray[k] = (a + (b - a) * t) * SCALE;
      }
      positionAttribute.needsUpdate = true;
      const c0 = i0 * 4, c1 = i1 * 4;
      const lerpCore = (o: number) => (sim!.core[c0 + o]! + (sim!.core[c1 + o]! - sim!.core[c0 + o]!) * t) * SCALE;
      uniforms.uCore.value.set(lerpCore(0), lerpCore(1), lerpCore(2));
      const bound = sim.core[c0 + 3]!;
      const next: Phase = sim.horizonRadius >= 1 ? "swallowed" : bound >= 0.97 ? "approach" : bound >= 0.5 ? "stretch" : "debris";
      if (next !== lastPhase) { lastPhase = next; setPhase(next); }
    };

    api.current = {
      applySim: (result) => {
        sim = result;
        const radius = result.horizonRadius * SCALE;
        hole.scale.setScalar(radius);
        ring.scale.setScalar(radius);
        glow.scale.setScalar(radius * 7);
        uniforms.uStarR.value = result.starRadius * SCALE;
        uniforms.uHorizon.value = radius;
        const scaledPath = new Float32Array(result.path.length);
        for (let i = 0; i < scaledPath.length; i++) scaledPath[i] = result.path[i]! * SCALE;
        pathLine.geometry.dispose();
        const pathGeometry = new THREE.BufferGeometry();
        pathGeometry.setAttribute("position", new THREE.BufferAttribute(scaledPath, 3));
        pathLine.geometry = pathGeometry;
        update(true);
      },
    };

    // Orbit-style camera: drag to rotate, wheel to zoom.
    let yaw = 0, pitch = 1.32, distance = 22;
    let dragging = false, lastX = 0, lastY = 0;
    const placeCamera = () => {
      camera.position.set(distance * Math.sin(pitch) * Math.sin(yaw), distance * Math.cos(pitch), distance * Math.sin(pitch) * Math.cos(yaw));
      camera.lookAt(0, 0, 0);
    };
    const onDown = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId); };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      yaw -= (event.clientX - lastX) * 0.006;
      pitch = Math.min(Math.PI - 0.2, Math.max(0.2, pitch - (event.clientY - lastY) * 0.006));
      lastX = event.clientX; lastY = event.clientY;
    };
    const onUp = () => { dragging = false; };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      distance = Math.min(60, Math.max(8, distance * (1 + Math.sign(event.deltaY) * 0.08)));
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointercancel", onUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    let frame = 0;
    let inViewport = true;
    const animate = () => {
      if (!inViewport) { frame = 0; return; }
      frame = requestAnimationFrame(animate);
      if (live.current.running && !dragging) yaw += 0.0007;
      starField.rotation.y += 0.00004;
      update(false);
      placeCamera();
      renderer.render(scene, camera);
    };
    animate();

    const visibility = new IntersectionObserver((entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      if (!visible && inViewport) { inViewport = false; cancelAnimationFrame(frame); frame = 0; }
      else if (visible && !inViewport) { inViewport = true; animate(); }
    }, { rootMargin: "140px 0px" });
    visibility.observe(root);

    const resize = new ResizeObserver(() => {
      const w = Math.max(1, root.clientWidth);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
      updatePointScale();
    });
    resize.observe(root);

    return () => {
      cancelAnimationFrame(frame);
      api.current = null;
      resize.disconnect();
      visibility.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointercancel", onUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material?.dispose());
        }
      });
      glowTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [height]);

  useEffect(() => {
    // The run is computed in one go; wait a moment so dragging a slider does not recompute on every tick.
    const id = window.setTimeout(() => {
      const result = simulateSpaghettification({ massRatio, beta, horizonFraction, particleCount: PARTICLES });
      api.current?.applySim(result);
    }, 80);
    return () => window.clearTimeout(id);
  }, [beta, massRatio, horizonFraction, height]);

  return (
    <div ref={host} className="relative w-full overflow-hidden rounded-lg border border-white/10 bg-[#030711]" style={{ height }} aria-label="Интерактивная трёхмерная модель разрушения звезды приливными силами">
      {unavailable && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#030711]/95 p-6 text-center" role="alert">
          <div className="max-w-sm">
            <p className="text-sm font-semibold text-white">3D-графика недоступна</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">Браузер не смог создать WebGL-контекст. Проверь аппаратное ускорение и обнови страницу.</p>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 px-3 py-1.5 text-[11px] text-slate-100 backdrop-blur">
        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: PHASE_COLOR[phase] }} />
        <span className="truncate">{PHASE_TEXT[phase]}</span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-md border border-white/10 bg-slate-950/55 px-2.5 py-1.5 text-[10px] text-slate-300/75 backdrop-blur">Перетаскивайте · колесо мыши — масштаб</div>
    </div>
  );
}
