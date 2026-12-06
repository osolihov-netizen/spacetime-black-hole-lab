import { useEffect, useRef } from "react";
import * as THREE from "three";
import { horizonRadius, iscoRadius } from "@/lib/physics";
import { MASS_RANGE, simClock, simStore } from "@/lib/sim-store";
import { pointsFragment, pointsVertex, quadFragment, quadVertex } from "./shaders";

const FOV = 0.9; // tan-space height of the view
const SIM_RATE = 30; // r_g/c of simulation time per real second at speed 1
const DISK_OUT = 14; // r_s
const PARTICLES = 1600;

interface Props {
  onReady: () => void;
  onError: (message: string) => void;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function BlackHoleScene({ onReady, onError }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const cbs = useRef({ onReady, onError });
  cbs.current = { onReady, onError };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const isMobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    const isLowMemory = isMobile || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory !== undefined && (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 4) || (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: isLowMemory ? "low-power" : "high-performance" });
    } catch {
      cbs.current.onError("WebGL is not available in this browser or on this device.");
      return;
    }
    renderer.autoClear = false;
    renderer.setClearColor(0x02030a, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);

    const uniforms = {
      uRes: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uSimT: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uCamRot: { value: new THREE.Matrix3() },
      uFov: { value: FOV },
      uHorizon: { value: 1 },
      uDiskIn: { value: 3 },
      uDiskOut: { value: DISK_OUT },
      uSpin: { value: 0 },
      uLensing: { value: 1 },
      uGrid: { value: 0 },
      uSteps: { value: isLowMemory ? 88 : 160 },
    };
    const quadScene = new THREE.Scene();
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({ uniforms, vertexShader: quadVertex, fragmentShader: quadFragment, depthTest: false, depthWrite: false });
    quadScene.add(new THREE.Mesh(quadGeo, quadMat));

    // Orbiting dust particles drawn over the ray-marched frame.
    const particleCount = isLowMemory ? 420 : PARTICLES;
    const rand = mulberry32(7);
    const aR = new Float32Array(particleCount), aPhi = new Float32Array(particleCount), aY = new Float32Array(particleCount), aSize = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.2 + Math.pow(rand(), 0.7) * 16;
      aR[i] = r;
      aPhi[i] = rand() * Math.PI * 2;
      aY[i] = (rand() - 0.5) * r * 0.06;
      aSize[i] = 0.6 + rand() * 1.8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3));
    pGeo.setAttribute("aR", new THREE.BufferAttribute(aR, 1));
    pGeo.setAttribute("aPhi", new THREE.BufferAttribute(aPhi, 1));
    pGeo.setAttribute("aY", new THREE.BufferAttribute(aY, 1));
    pGeo.setAttribute("aSize", new THREE.BufferAttribute(aSize, 1));
    const pUniforms = { uSimT: { value: 0 }, uSpin: { value: 0 }, uPR: { value: 1 } };
    const pMat = new THREE.ShaderMaterial({
      uniforms: pUniforms, vertexShader: pointsVertex, fragmentShader: pointsFragment,
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    const pScene = new THREE.Scene();
    pScene.add(points);
    const cam = new THREE.PerspectiveCamera((2 * Math.atan(FOV / 2) * 180) / Math.PI, 1, 0.1, 300);

    const maxPR = Math.min(window.devicePixelRatio || 1, isLowMemory ? 1 : 1.5);
    let pr = isLowMemory ? 0.68 : Math.min(1, maxPR);
    let steps = isLowMemory ? 88 : 160;
    let dirty = true;
    let readySent = false;
    let azimuth = 0.9;
    let realT = 0;
    let last = performance.now();
    let lastRender = 0;
    let frameAcc = 0, frameCount = 0;
    const size = new THREE.Vector2();

    const resize = () => {
      const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(size);
      uniforms.uRes.value.copy(size);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      pUniforms.uPR.value = pr;
      dirty = true;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    let raf = 0;
    let zoomFactor = 1;
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartDistance = 0;
    let pinchStartZoom = 1;
    const pointerDistance = () => {
      const points = Array.from(activePointers.values());
      if (points.length < 2) return 0;
      return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    };
    const requestInteractionFrame = () => {
      dirty = true;
      if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const pointerDown = (event: PointerEvent) => {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      renderer.domElement.setPointerCapture(event.pointerId);
      if (activePointers.size === 2) {
        pinchStartDistance = Math.max(1, pointerDistance());
        pinchStartZoom = zoomFactor;
      }
    };
    const pointerMove = (event: PointerEvent) => {
      if (!activePointers.has(event.pointerId)) return;
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activePointers.size >= 2 && pinchStartDistance > 0) {
        zoomFactor = THREE.MathUtils.clamp(pinchStartZoom * pointerDistance() / pinchStartDistance, 0.55, 2.4);
        requestInteractionFrame();
      }
    };
    const pointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      if (activePointers.size < 2) pinchStartDistance = 0;
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomFactor = THREE.MathUtils.clamp(zoomFactor * (event.deltaY < 0 ? 1.08 : 0.92), 0.55, 2.4);
      requestInteractionFrame();
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);
    renderer.domElement.addEventListener("wheel", wheel, { passive: false });
    let unsub = () => {};

    const onLost = (e: Event) => {
      e.preventDefault();
      cbs.current.onError("The graphics context was lost. Reload the page to restart the simulation.");
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    const f = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), worldUp = new THREE.Vector3(0, 1, 0);
    const tick = (now: number) => {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const p = simStore.get();
      if (p.paused && !dirty) return;
      if (now - lastRender < (isLowMemory ? 1000 / 30 : 1000 / 60)) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastRender = now;
      if (!p.paused) {
        realT += dt;
        simClock.t += dt * p.speed * SIM_RATE;
        azimuth += dt * 0.03;
      }
      // Quality targets
      const targetSteps = p.quality === "low" ? (isLowMemory ? 60 : 90) : p.quality === "high" ? (isLowMemory ? 140 : 220) : steps;
      if (p.quality === "low" && pr !== 0.6) { pr = 0.6; resize(); }
      if (p.quality === "high" && pr !== maxPR) { pr = maxPR; resize(); }

      const massNorm = (p.logMass - MASS_RANGE.min) / (MASS_RANGE.max - MASS_RANGE.min);
      const dist = (25 - 11 * massNorm) / zoomFactor;
      const elev = 0.11 + 0.035 * Math.sin(realT * 0.11);
      const camPos = uniforms.uCamPos.value.set(
        Math.cos(azimuth) * Math.cos(elev) * dist,
        Math.sin(elev) * dist,
        Math.sin(azimuth) * Math.cos(elev) * dist,
      );
      f.copy(camPos).multiplyScalar(-1).normalize();
      right.crossVectors(f, worldUp).normalize();
      up.crossVectors(right, f);
      uniforms.uCamRot.value.set(right.x, up.x, f.x, right.y, up.y, f.y, right.z, up.z, f.z);
      cam.position.copy(camPos);
      cam.up.copy(worldUp);
      cam.lookAt(0, 0, 0);

      uniforms.uTime.value = realT;
      uniforms.uSimT.value = simClock.t;
      uniforms.uSpin.value = p.spin;
      uniforms.uHorizon.value = horizonRadius(p.spin) / 2;
      uniforms.uDiskIn.value = iscoRadius(p.spin) / 2;
      uniforms.uLensing.value = p.lensing ? 1 : 0;
      uniforms.uGrid.value = p.grid ? 1 : 0;
      uniforms.uSteps.value = targetSteps;
      pUniforms.uSimT.value = simClock.t;
      pUniforms.uSpin.value = p.spin;

      renderer.clear();
      renderer.render(quadScene, quadCam);
      renderer.render(pScene, cam);
      dirty = false;

      if (!readySent) {
        readySent = true;
        simClock.ready = true;
        el.dataset["sceneReady"] = "true";
        cbs.current.onReady();
      }
      // Adaptive resolution (auto mode only, while animating)
      if (!p.paused && p.quality === "auto") {
        frameAcc += dt * 1000;
        frameCount++;
        if (frameCount >= 40) {
          const avg = frameAcc / frameCount;
          simClock.frameMs = avg;
          if (avg > 26 && (pr > 0.5 || steps > 100)) {
            if (steps > 110) steps -= 20; else { pr = Math.max(0.5, pr - 0.1); resize(); }
          } else if (avg < 15 && (pr < maxPR || steps < 200)) {
            if (steps < 200) steps += 20; else { pr = Math.min(maxPR, pr + 0.1); resize(); }
          }
          frameAcc = 0; frameCount = 0;
        }
      }
      simClock.pixelRatio = pr;
      simClock.steps = targetSteps;
      if (!p.paused) raf = requestAnimationFrame(tick);
    };
    unsub = simStore.subscribe(() => { dirty = true; if (!raf && !document.hidden) raf = requestAnimationFrame(tick); });
    const onVisibilityChange = () => {
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else if (!simStore.get().paused || dirty) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      unsub();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      renderer.domElement.removeEventListener("wheel", wheel);
      quadGeo.dispose(); quadMat.dispose(); pGeo.dispose(); pMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      simClock.ready = false;
    };
  }, []);

  return <div ref={ref} className="absolute inset-0" />;
}
