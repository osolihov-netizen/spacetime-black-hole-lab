import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface CasimirSceneParams {
  /** Gap between plates in metres. */
  gap: number;
  running: boolean;
  /** Increments on reset: rewinds fluctuation phase. */
  resetKey: number;
}

const BLUE = 0x6db4d8;
const AMBER = 0xd8944e;

// Log-scale visual range: 10 nm … 10 µm mapped to a plate separation of 0.8…8 units.
const VIS_MIN = Math.log10(0.01);
const VIS_MAX = Math.log10(10);
const visualGap = (gapMetres: number) => {
  const um = gapMetres * 1e6;
  const t = (Math.log10(Math.min(Math.max(um, 0.01), 10)) - VIS_MIN) / (VIS_MAX - VIS_MIN);
  return 0.8 + t * 7.2;
};

/**
 * Real-time 3D illustration of the Casimir effect: two conducting plates,
 * vacuum fluctuation sheets between them, standing-wave modes and force arrows.
 * Fluctuations are rendered as field-intensity layers, NOT particles:
 * virtual photons are not literal balls flying between the plates.
 */
export default function CasimirScene({ gap, running, resetKey }: CasimirSceneParams) {
  const mountRef = useRef<HTMLDivElement>(null);
  const params = useRef({ gap, running, resetKey });
  params.current = { gap, running, resetKey };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isMobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    const isLowMemory = isMobile || (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4)
      || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory !== undefined && (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 4);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isLowMemory, alpha: true, powerPreference: isLowMemory ? "low-power" : "high-performance" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(isLowMemory ? (isMobile ? 0.9 : 0.85) : 1.5, window.devicePixelRatio || 1));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const orbitRadius = 15;
    let zoomScale = 1;
    let azimuth = 0.72;
    camera.position.set(9.5, 6.5, 11);

    scene.add(new THREE.AmbientLight(0x404860, 1.1));
    const key = new THREE.DirectionalLight(0xbfd8ee, 1.6);
    key.position.set(6, 10, 7);
    scene.add(key);
    const fieldLight = new THREE.PointLight(BLUE, 18, 14, 2);
    fieldLight.position.set(0, 0.5, 0);
    scene.add(fieldLight);
    const rim = new THREE.DirectionalLight(0x6db4d8, 0.9);
    rim.position.set(-7, 4, -6);
    scene.add(rim);

    // Conducting plates: metallic slabs
    const plateGeo = new THREE.BoxGeometry(1, 1, 1);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x9fb4c8,
      metalness: 0.92,
      roughness: 0.32,
      emissive: 0x0a1420,
      emissiveIntensity: 0.35,
    });
    const topPlate = new THREE.Mesh(plateGeo, plateMat);
    const bottomPlate = new THREE.Mesh(plateGeo, plateMat);
    scene.add(topPlate, bottomPlate);

    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const edgeMat = new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.55 });
    const topEdges = new THREE.LineSegments(edgeGeo, edgeMat);
    const bottomEdges = new THREE.LineSegments(edgeGeo, edgeMat);
    scene.add(topEdges, bottomEdges);

    // Vacuum fluctuation sheets between the plates (additive translucent layers)
    const SHEETS = 10;
    const sheetGeo = new THREE.PlaneGeometry(1, 1, 80, 48);
    const sheetMats: THREE.ShaderMaterial[] = [];
    const sheets: THREE.Mesh[] = [];
    for (let i = 0; i < SHEETS; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uIndex: { value: i }, uAmplitude: { value: 0.12 } },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          uniform float uTime;
          uniform float uIndex;
          uniform float uAmplitude;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            float phase = uTime * 1.7 - uIndex * 0.62;
            float wave = sin(uv.x * 18.0 + phase) * cos(uv.y * 13.0 - phase * 0.72);
            vec3 displaced = position;
            displaced.z += wave * uAmplitude;
            vWave = wave;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
          }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uIndex;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            float interference = 0.5 + 0.5 * sin(vUv.x * 30.0 + vUv.y * 19.0 - uTime * 2.1 + uIndex);
            float edge = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
            float crest = smoothstep(0.15, 0.9, abs(vWave) * 0.7 + interference * 0.45);
            vec3 color = mix(vec3(0.08, 0.34, 0.62), vec3(0.56, 0.86, 1.0), crest);
            float alpha = (0.035 + crest * 0.16 + interference * 0.055) * edge;
            gl_FragColor = vec4(color, alpha);
          }`,
      });
      const mesh = new THREE.Mesh(sheetGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      sheets.push(mesh);
      sheetMats.push(mat);
      scene.add(mesh);
    }

    // Standing-wave modes n = 1..3 beside the plates (side view plane)
    const modeMats: THREE.LineBasicMaterial[] = [];
    const modeLines: THREE.Line[] = [];
    for (let n = 1; n <= 3; n++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(129 * 3), 3));
      const mat = new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.8 - (n - 1) * 0.2 });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      modeLines.push(line);
      modeMats.push(mat);
      scene.add(line);
    }

    // Force arrows pulling the plates together
    const makeArrow = (color: number) => {
      const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 0), 1, color, 0.42, 0.22);
      const lineMat = arrow.line.material as THREE.LineBasicMaterial;
      const coneMat = arrow.cone.material as THREE.MeshBasicMaterial;
      lineMat.transparent = true;
      coneMat.transparent = true;
      lineMat.opacity = 0.95;
      coneMat.opacity = 0.95;
      return arrow;
    };
    const arrowTop = makeArrow(AMBER);
    const arrowBottom = makeArrow(0xd0b070);
    scene.add(arrowTop, arrowBottom);

    const grid = new THREE.GridHelper(26, 26, 0x24303e, 0x1a2430);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.5;
    scene.add(grid);

    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";
    renderer.domElement.setAttribute("aria-hidden", "true");
    mount.appendChild(renderer.domElement);
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let raf = 0;
    let inViewport = true;
    let last = performance.now();
    let phase = 0;
    let lastResetKey = params.current.resetKey;
    let dragging = false;
    let lastPointerX = 0;
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartDistance = 0;
    let pinchStartZoom = 1;
    const pointerDistance = () => {
      const points = Array.from(activePointers.values());
      return points.length < 2 ? 0 : Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    };
    const pointerDown = (event: PointerEvent) => {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      renderer.domElement.setPointerCapture(event.pointerId);
      if (activePointers.size === 1) {
        dragging = true;
        lastPointerX = event.clientX;
      } else if (activePointers.size === 2) {
        dragging = false;
        pinchStartDistance = Math.max(1, pointerDistance());
        pinchStartZoom = zoomScale;
      }
    };
    const pointerMove = (event: PointerEvent) => {
      if (!activePointers.has(event.pointerId)) return;
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activePointers.size >= 2 && pinchStartDistance > 0) {
        zoomScale = THREE.MathUtils.clamp(pinchStartZoom * pointerDistance() / pinchStartDistance, 0.55, 2.2);
      } else if (dragging) {
        azimuth += (event.clientX - lastPointerX) * 0.008;
        lastPointerX = event.clientX;
      }
    };
    const pointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        dragging = true;
        lastPointerX = remaining.x;
      } else {
        dragging = false;
        pinchStartDistance = 0;
      }
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomScale = THREE.MathUtils.clamp(zoomScale * (event.deltaY < 0 ? 1.08 : 0.92), 0.55, 2.2);
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);
    renderer.domElement.addEventListener("wheel", wheel, { passive: false });

    const frameInterval = isLowMemory ? 1000 / 30 : 1000 / 45;
    const tick = (now: number) => {
      if (!inViewport) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      if (now - last < frameInterval) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const p = params.current;
      if (p.resetKey !== lastResetKey) {
        lastResetKey = p.resetKey;
        phase = 0;
      }
      if (p.running) phase += dt * 1.6;

      const vg = visualGap(p.gap);
      const plate = 8;
      const thickness = 0.3;
      const halfGap = vg / 2;
      const center = 0.5;

      topPlate.scale.set(plate, thickness, plate);
      topPlate.position.set(0, center + halfGap + thickness / 2, 0);
      bottomPlate.scale.set(plate, thickness, plate);
      bottomPlate.position.set(0, center - halfGap - thickness / 2, 0);
      topEdges.scale.copy(topPlate.scale);
      topEdges.position.copy(topPlate.position);
      bottomEdges.scale.copy(bottomPlate.scale);
      bottomEdges.position.copy(bottomPlate.position);

      // Fluctuation sheets: standing-wave envelope sin(πy/a) with animated intensity
      for (let i = 0; i < SHEETS; i++) {
        const y = (i + 1) / (SHEETS + 1);
        const mesh = sheets[i];
        mesh.scale.set(plate, plate, 1);
        mesh.position.set(0, center - halfGap + y * vg, 0);
        const envelope = Math.sin(Math.PI * y);
        const wave = 0.5 + 0.5 * Math.sin(phase * 2.2 - y * Math.PI * 2);
        sheetMats[i].uniforms.uTime.value = phase;
        sheetMats[i].uniforms.uAmplitude.value = (0.045 + 0.12 * envelope * wave) * Math.min(1.2, vg / 3);
        mesh.rotation.z = Math.sin(phase * 0.7 + y * 4) * 0.02;
      }

      // Quantized modes nπ/a drawn beside the plates
      for (let n = 1; n <= 3; n++) {
        const line = modeLines[n - 1];
        const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
        const arr = pos.array as Float32Array;
        line.visible = true;
        for (let k = 0; k < 129; k++) {
          const t = k / 128;
          arr[k * 3] = plate / 2 + 1.2;
          arr[k * 3 + 1] = center - halfGap + t * vg;
          arr[k * 3 + 2] = Math.sin(n * Math.PI * t) * (0.6 + 0.15 * Math.sin(phase * 1.8 + n));
        }
        pos.needsUpdate = true;
      }

      // Arrows: relative length from |P| ∝ 1/a⁴ (log-compressed for display)
      const pressureRel = 1 / Math.pow(vg, 4);
      const rel = Math.min(1, Math.log10(1 + pressureRel) / 6.5);
      const len = 0.5 + rel * 3;
      const x = plate / 2 + 1.8;
      arrowTop.position.set(x, center + halfGap + thickness / 2 + 0.05, 0);
      arrowTop.setDirection(new THREE.Vector3(0, -1, 0));
      arrowTop.setLength(len, 0.42, 0.2);
      arrowBottom.position.set(x, center - halfGap - thickness / 2 - 0.05, 0);
      arrowBottom.setDirection(new THREE.Vector3(0, 1, 0));
      arrowBottom.setLength(len, 0.42, 0.2);

      fieldLight.intensity = 12 + 8 * (0.5 + 0.5 * Math.sin(phase * 1.4));
      if (p.running) azimuth += dt * 0.05;
      camera.position.set(Math.cos(azimuth) * orbitRadius / zoomScale, 6.5 / zoomScale, Math.sin(azimuth) * orbitRadius / zoomScale);
      camera.lookAt(0, 0.5, 0);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);
    const visibilityObserver = new IntersectionObserver((entries) => {
      const nextVisible = entries.some((entry) => entry.isIntersecting);
      if (!nextVisible && inViewport) {
        inViewport = false;
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (nextVisible && !inViewport) {
        inViewport = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }, { rootMargin: "120px 0px" });
    visibilityObserver.observe(mount);

    return () => {
      cancelAnimationFrame(raf);
      visibilityObserver.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      renderer.domElement.removeEventListener("wheel", wheel);
      renderer.domElement.remove();
      renderer.dispose();
      plateGeo.dispose();
      plateMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      sheetGeo.dispose();
      sheetMats.forEach((m) => m.dispose());
      modeMats.forEach((m) => m.dispose());
      modeLines.forEach((l) => l.geometry.dispose());
      grid.dispose();
    };
  }, []);

  return <div ref={mountRef} className="h-[440px] w-full overflow-hidden rounded-lg" />;
}
