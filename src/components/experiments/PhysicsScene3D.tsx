import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { quadFragment, quadVertex } from "@/components/sim/shaders";

export type PhysicsSceneVariant =
  | "black-hole"
  | "orbital-motion"
  | "binary-orbit"
  | "spacetime"
  | "relativity"
  | "double-slit"
  | "neutron-stars"
  | "kilonova"
  | "star-collision"
  | "spaghettification"
  | "precession"
  | "pulsar"
  | "black-hole-merger"
  | "supernova"
  | "relativistic-jets"
  | "gravitational-lensing"
  | "galaxy-collision"
  | "gravitational-waves"
  | "magnetic-field"
  | "spectroscopy"
  | "stellar-fusion";

type Props = {
  variant: PhysicsSceneVariant;
  height?: number;
  intensity?: number;
  eccentricity?: number;
  progress?: number;
  beta?: number;
  observePath?: boolean;
  orbitalMassRatio?: number;
  running?: boolean;
};

const PALETTE = {
  cyan: 0x67d9ff,
  blue: 0x397dff,
  violet: 0x9b83ff,
  amber: 0xffb45f,
  white: 0xe8f5ff,
  hot: 0xff713f,
};

function makeLine(points: THREE.Vector3[], color: number, opacity = 0.7, dashed = false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = dashed
    ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.18, gapSize: 0.12 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.Line(geometry, material);
  if (dashed) line.computeLineDistances();
  return line;
}

export function PhysicsScene3D({
  variant,
  height = 560,
  intensity = 1,
  eccentricity = 0.25,
  progress = 0,
  beta = 0.7,
  observePath = false,
  orbitalMassRatio = 0.5,
  running = true,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  useEffect(() => {
    const root = host.current;
    if (!root) return;
    if (!("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "260px 0px" });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  const settings = useRef({ intensity, eccentricity, progress, beta, observePath, orbitalMassRatio, running });
  settings.current = { intensity, eccentricity, progress, beta, observePath, orbitalMassRatio, running };

  useEffect(() => {
    if (!visible) return;
    const root = host.current;
    if (!root) return;
    // Reuse the exact ray-marched black-hole renderer from the Overview hero in single-hole experiments.
    const overviewRaymarch = ["black-hole", "relativistic-jets", "gravitational-lensing", "spacetime"].includes(variant);
    const rayHoleRadius = variant === "black-hole" ? 1.18 : variant === "relativistic-jets" ? 0.9 : variant === "gravitational-lensing" ? 0.76 : 0.78;
    const isMobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    const isLowMemory = isMobile || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory !== undefined && (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 4) || (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isLowMemory, alpha: true, powerPreference: isLowMemory ? "low-power" : "high-performance" });
    } catch {
      root.dataset.webgl = "unavailable";
      setWebglUnavailable(true);
      return;
    }
    root.dataset.webgl = "ready";
    setWebglUnavailable(false);
    const initialWidth = Math.max(1, root.clientWidth);
    // Render at native device resolution on capable desktops (up to DPR 2 for 4K-class output),
    // while keeping a strict GPU budget on mobile and low-memory devices.
    const devicePixelRatio = window.devicePixelRatio || 1;
    const highEndDesktop = !isLowMemory && (navigator.hardwareConcurrency ?? 8) >= 8
      && ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) >= 8;
    renderer.setPixelRatio(isLowMemory ? Math.min(isMobile ? 0.9 : 0.85, devicePixelRatio) : Math.min(highEndDesktop ? 2 : 1.5, devicePixelRatio));
    renderer.shadowMap.enabled = !isLowMemory;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = !isLowMemory;
    renderer.setSize(initialWidth, height);
    renderer.autoClear = !overviewRaymarch;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";
    root.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030711, 0.018);
    const camera = new THREE.PerspectiveCamera(42, initialWidth / height, 0.1, 180);
    camera.position.set(0, 5.8, 12.8);
    const target = new THREE.Vector3(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0x9fcaff, 0x080b18, 1.35));
    const key = new THREE.DirectionalLight(0xe4f4ff, 2.1);
    key.position.set(5, 9, 7);
    key.castShadow = !isLowMemory;
    key.shadow.mapSize.set(isLowMemory ? 256 : highEndDesktop ? 2048 : 1024, isLowMemory ? 256 : highEndDesktop ? 2048 : 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 40;
    key.shadow.bias = -0.00008;
    scene.add(key);
    const rim = new THREE.PointLight(PALETTE.cyan, 30, 24, 2);
    rim.position.set(-5, 3, -3);
    scene.add(rim);
    const warm = new THREE.PointLight(PALETTE.amber, 20, 18, 2);
    warm.position.set(4, -2, 4);
    scene.add(warm);

    // Deep-field stars, distributed in a spherical shell around the experiment.
    const starCount = isLowMemory ? 500 : 1800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const radius = 24 + Math.random() * 70;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.cos(phi);
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      const tint = Math.random();
      starColors[i * 3] = 0.2 + tint * 0.3;
      starColors[i * 3 + 1] = 0.24 + tint * 0.32;
      starColors[i * 3 + 2] = 0.32 + tint * 0.34;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: false, sizeAttenuation: true, depthTest: true, depthWrite: false, fog: false }));
    stars.renderOrder = -1000; // Draw the dim starfield first, so opaque foreground objects always cover it.
    stars.visible = !overviewRaymarch; // Ray-marched scenes already contain their own sky; this shell would otherwise render in front of it.
    scene.add(stars);

    const animated: Array<(t: number) => void> = [];
    const rayUniforms = overviewRaymarch ? {
      uRes: { value: new THREE.Vector2(initialWidth, height) },
      uTime: { value: 0 }, uSimT: { value: 0 },
      uCamPos: { value: new THREE.Vector3() }, uCamRot: { value: new THREE.Matrix3() },
      uFov: { value: 0.9 },
      uHorizon: { value: 1 }, uDiskIn: { value: 3 }, uDiskOut: { value: 14 },
      uSpin: { value: 0.35 }, uLensing: { value: 1 }, uGrid: { value: 0 },
      uSteps: { value: isLowMemory ? 88 : 160 },
    } : null;
    const rayScene = new THREE.Scene();
    const rayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    let rayGeometry: THREE.PlaneGeometry | null = null;
    let rayMaterial: THREE.ShaderMaterial | null = null;
    if (rayUniforms) {
      rayGeometry = new THREE.PlaneGeometry(2, 2);
      rayMaterial = new THREE.ShaderMaterial({ uniforms: rayUniforms, vertexShader: quadVertex, fragmentShader: quadFragment, depthTest: false, depthWrite: false, toneMapped: false });
      rayScene.add(new THREE.Mesh(rayGeometry, rayMaterial));
    }
    // Procedural bloom texture: adds a soft optical halo without a post-processing dependency.
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = isLowMemory ? 64 : 128;
    const glowContext = glowCanvas.getContext("2d");
    if (glowContext) {
      const gradient = glowContext.createRadialGradient(64, 64, 2, 64, 64, 64);
      gradient.addColorStop(0, "rgba(255,255,255,0.9)");
      gradient.addColorStop(0.12, "rgba(180,225,255,0.42)");
      gradient.addColorStop(0.38, "rgba(90,160,255,0.12)");
      gradient.addColorStop(1, "rgba(30,80,180,0)");
      glowContext.fillStyle = gradient;
      glowContext.fillRect(0, 0, 128, 128);
    }
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    glowTexture.colorSpace = THREE.SRGBColorSpace;

    // One reusable plasma map gives luminous bodies a textured photosphere.
    const plasmaCanvas = document.createElement("canvas");
    plasmaCanvas.width = isLowMemory ? 512 : 1024;
    plasmaCanvas.height = isLowMemory ? 256 : 512;
    const plasmaContext = plasmaCanvas.getContext("2d");
    if (plasmaContext) {
      // Multi-scale procedural photosphere: mottled convection cells and fine granular detail.
      const width = plasmaCanvas.width, height = plasmaCanvas.height;
      const pixels = plasmaContext.createImageData(width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const a = Math.sin(x * 0.026 + Math.sin(y * 0.019) * 2.4);
          const b = Math.sin(y * 0.061 + Math.sin(x * 0.013) * 3.1);
          const c = Math.sin((x + y) * 0.115 + Math.sin(x * 0.037 - y * 0.043) * 2.0);
          const d = Math.sin(x * 0.31 + Math.sin(y * 0.27) * 1.7) * Math.sin(y * 0.29);
          const grain = (Math.random() - 0.5) * 0.16;
          const heat = THREE.MathUtils.clamp(0.52 + a * 0.17 + b * 0.13 + c * 0.09 + d * 0.055 + grain, 0, 1);
          const i = (y * width + x) * 4;
          pixels.data[i] = 74 + heat * 181;
          pixels.data[i + 1] = 15 + heat * 174;
          pixels.data[i + 2] = 18 + heat * 112;
          pixels.data[i + 3] = 255;
        }
      }
      plasmaContext.putImageData(pixels, 0, 0);
      const hotCells = plasmaContext.createRadialGradient(512, 256, 18, 512, 256, 420);
      hotCells.addColorStop(0, "rgba(255,244,210,0.26)");
      hotCells.addColorStop(0.48, "rgba(255,126,55,0.09)");
      hotCells.addColorStop(1, "rgba(255,65,30,0)");
      plasmaContext.fillStyle = hotCells;
      plasmaContext.fillRect(0, 0, width, height);
    }
    const plasmaTexture = new THREE.CanvasTexture(plasmaCanvas);
    plasmaTexture.colorSpace = THREE.SRGBColorSpace;
    plasmaTexture.wrapS = THREE.RepeatWrapping;
    plasmaTexture.anisotropy = 4;

    const sphere = (radius: number, color: number, roughness = 0.3, metalness = 0.15, emissive = 0x000000) => {
      const material = new THREE.MeshPhysicalMaterial({
        color, roughness, metalness, emissive,
        map: emissive === 0x000000 ? null : plasmaTexture,
        emissiveIntensity: emissive === 0x000000 ? 0 : 1.65,
        clearcoat: 0.72, clearcoatRoughness: 0.2,
        sheen: 0.18, sheenRoughness: 0.42,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, isLowMemory ? 40 : 96, isLowMemory ? 28 : 64), material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);

      // A thin Fresnel atmosphere makes luminous bodies read as spherical plasma, not plastic balls.
      if (emissive !== 0x000000) {
        const atmosphere = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 1.075, isLowMemory ? 32 : 96, isLowMemory ? 20 : 64),
          new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: `varying vec3 vNormal; varying vec3 vView; varying vec2 vUv; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); vUv=uv; gl_Position=projectionMatrix*mv; }`,
            fragmentShader: `uniform float uTime; varying vec3 vNormal; varying vec3 vView; varying vec2 vUv; void main(){ float rim=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),2.0); float turbulence=0.72+0.28*sin(vUv.y*38.0+uTime*1.7+sin(vUv.x*21.0-uTime)*1.4); vec3 c=mix(vec3(1.0,0.24,0.06),vec3(0.28,0.62,1.0),0.35+0.35*sin(uTime*0.35)); gl_FragColor=vec4(c,rim*turbulence*0.42); }`,
          })
        );
        mesh.add(atmosphere);
        const atmosphereMaterial = atmosphere.material as THREE.ShaderMaterial;
        animated.push((t) => { atmosphereMaterial.uniforms.uTime.value = t; });

        // A second turbulent corona shell gives the photosphere visible depth.
        const corona = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 1.17, isLowMemory ? 32 : 96, isLowMemory ? 20 : 64),
          new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uHeat: { value: new THREE.Color(emissive) } },
            transparent: true, depthWrite: false, side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            vertexShader: 'varying vec3 vNormal; varying vec3 vView; varying vec2 vUv; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); vUv=uv; gl_Position=projectionMatrix*mv; }',
            fragmentShader: 'uniform float uTime; uniform vec3 uHeat; varying vec3 vNormal; varying vec3 vView; varying vec2 vUv; void main(){ float limb=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),1.35); float bands=0.5+0.5*sin(vUv.y*94.0+uTime*2.8+sin(vUv.x*27.0-uTime*1.4)*3.0); float filaments=0.5+0.5*sin(vUv.x*71.0+vUv.y*39.0-uTime*3.6); float alpha=limb*(0.035+0.12*bands+0.075*filaments); vec3 hot=mix(uHeat,vec3(1.0,0.78,0.48),0.38+0.22*bands); gl_FragColor=vec4(hot,alpha); }',
          })
        );
        mesh.add(corona);
        const coronaMaterial = corona.material as THREE.ShaderMaterial;
        animated.push((t) => { coronaMaterial.uniforms.uTime.value = t; corona.rotation.y = t * 0.035; corona.rotation.z = Math.sin(t * 0.18) * 0.025; });

        // Magnetic-loop prominences: curved luminous plasma arches over the stellar surface.
        const loops: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const angle = i * Math.PI * 2 / 3;
          const points = Array.from({ length: 17 }, (_, j) => {
            const u = j / 16;
            const arch = Math.sin(u * Math.PI);
            const a = angle + (u - 0.5) * 0.82;
            return new THREE.Vector3(Math.cos(a) * radius * (0.92 + arch * 0.24), radius * arch * 0.42, Math.sin(a) * radius * (0.92 + arch * 0.24));
          });
          const loop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, radius * 0.012, 7, false), new THREE.MeshBasicMaterial({ color: emissive, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false }));
          mesh.add(loop);
          loops.push(loop);
        }
        animated.push((t) => { loops.forEach((loop, i) => { loop.rotation.y = Math.sin(t * 0.22 + i) * 0.08; (loop.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2)); }); });

        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTexture, color, transparent: true, opacity: 0.28,
          blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        glow.scale.set(radius * 5.2, radius * 5.2, 1);
        mesh.add(glow);
      }
      return mesh;
    };
    const ring = (radius: number, tube: number, color: number, opacity = 0.8) => {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 12, 180),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      scene.add(mesh);
      return mesh;
    };
    const blackHole = (radius: number) => {
      if (overviewRaymarch) return new THREE.Group();
      const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(radius, isLowMemory ? 64 : 160, isLowMemory ? 40 : 96),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      const photonMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",fragmentShader:"uniform float uTime;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){float n=hash(floor(vUv*vec2(180.0,12.0)));float flow=.5+.5*sin(vUv.x*19.0-uTime*.24+sin(vUv.x*7.0)*1.7);float fil=smoothstep(.18,.92,n*.55+flow*.65);vec3 c=mix(vec3(.28,.075,.025),vec3(1.0,.78,.49),pow(flow,2.4));gl_FragColor=vec4(c,(.08+.48*fil)*smoothstep(0.0,.12,vUv.y)*(1.0-smoothstep(.88,1.0,vUv.y)));}"});
      const lensShellMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,toneMapped:false,vertexShader:"varying vec3 n;varying vec3 v;varying vec2 uv0;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);uv0=uv;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform float uTime;varying vec3 n;varying vec3 v;varying vec2 uv0;void main(){float rim=pow(1.0-max(dot(normalize(n),normalize(v)),0.0),2.4);float q=.65+.35*sin(uv0.x*54.0+uTime*.18+sin(uv0.y*23.0)*2.0);vec3 c=mix(vec3(.24,.075,.035),vec3(1.0,.67,.39),smoothstep(.25,.95,q));gl_FragColor=vec4(c,rim*.22*q);}"});
      const lensShell=new THREE.Mesh(new THREE.SphereGeometry(radius*1.16,isLowMemory?48:112,isLowMemory?32:72),lensShellMaterial);horizon.add(lensShell);animated.push((t)=>{lensShellMaterial.uniforms.uTime.value=t;});
      const photon = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.105, radius * 0.008, 6, isLowMemory ? 100 : 220),
        photonMaterial
      );
      photon.rotation.x = Math.PI / 2.12;
      horizon.add(photon);
      animated.push((t) => { photonMaterial.uniforms.uTime.value = t; });
      return horizon;
    };
    const point = (color: number, power: number, distance: number) => {
      const light = new THREE.PointLight(color, power, distance, 2);
      scene.add(light);
      return light;
    };

    // Thin, turbulent accretion disc with a hot inner edge and cooler outer flow.
    const accretionDisk = (innerRadius: number, outerRadius: number) => {
      const material = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uInner: { value: innerRadius }, uOuter: { value: outerRadius } },
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec3 vLocal; void main(){ vLocal=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `
          uniform float uTime; uniform float uInner; uniform float uOuter; varying vec3 vLocal;
          float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
          float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
          void main(){
            float r=length(vLocal.xy),angle=atan(vLocal.y,vLocal.x);
            float x=clamp((r-uInner)/(uOuter-uInner),0.0,1.0);
            float edge=smoothstep(0.0,0.045,x)*(1.0-smoothstep(0.84,1.0,x));
            float flow=angle- uTime*(0.9+1.8/(r*r+0.2));
            float turbulence=noise(vec2(angle*8.0+uTime*0.16,r*13.0-flow*0.24));
            float filaments=noise(vec2(angle*31.0-flow*0.65,r*37.0));
            float temp=pow(uInner/max(r,uInner),0.78);
            float doppler=pow(clamp(0.78+0.42*cos(angle+0.55),0.28,1.22),2.0);
            vec3 cool=vec3(0.12,0.045,0.018);
            vec3 orange=vec3(0.82,0.22,0.045);
            vec3 hot=vec3(1.0,0.78,0.48);
            vec3 color=mix(cool,orange,smoothstep(0.08,0.72,temp));
            color=mix(color,hot,smoothstep(0.68,0.98,temp)*0.9);
            float structure=0.38+0.42*turbulence+0.28*filaments;
            float alpha=edge*structure*doppler*(0.26+0.48*temp);
            gl_FragColor=vec4(color*doppler*(0.72+0.58*structure),alpha);
          }`
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(innerRadius, outerRadius, 320, 48), material);
      mesh.userData.shaderMaterial = material;
      scene.add(mesh);
      return mesh;
    };

    if (variant === "orbital-motion") {
      const orbitA = 4.15;
      const solveEccentricAnomaly = (mean: number, e: number) => {
        let E = mean;
        for (let i = 0; i < 18; i++) {
          const delta = (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
          E -= delta;
          if (Math.abs(delta) < 1e-12) break;
        }
        return E;
      };
      const e0 = THREE.MathUtils.clamp(settings.current.eccentricity, 0, 0.8);
      const q0 = THREE.MathUtils.clamp(settings.current.orbitalMassRatio, 0.000001, 0.999999);
      const makeTrack = (fraction: number, color: number, opacity: number) => {
        const points: THREE.Vector3[] = [];
        for (let i = 0; i <= 320; i++) {
          const E = solveEccentricAnomaly((i / 320) * Math.PI * 2, e0);
          const rx = orbitA * (Math.cos(E) - e0);
          const rz = orbitA * Math.sqrt(1 - e0 * e0) * Math.sin(E);
          points.push(new THREE.Vector3(rx * fraction, 0, rz * fraction));
        }
        const line = makeLine(points, color, opacity);
        line.visible = false;
        scene.add(line);
        return line;
      };
      const trackA = makeTrack(-q0, PALETTE.violet, q0 < 0.001 ? 0 : 0.78);
      const trackB = makeTrack(1 - q0, PALETTE.cyan, 0.72);
      const updateTrack = (line: THREE.Line, fraction: number, eccentricityValue: number) => {
        const position = line.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i <= 320; i++) {
          const E = solveEccentricAnomaly((i / 320) * Math.PI * 2, eccentricityValue);
          const rx = orbitA * (Math.cos(E) - eccentricityValue);
          const rz = orbitA * Math.sqrt(1 - eccentricityValue * eccentricityValue) * Math.sin(E);
          position.setXYZ(i, rx * fraction, 0, rz * fraction);
        }
        position.needsUpdate = true;
        line.geometry.computeBoundingSphere();
      };
      const plane = new THREE.Mesh(
        new THREE.CircleGeometry(4.65, 128),
        new THREE.MeshBasicMaterial({ color: 0x17314b, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = -0.045;
      scene.add(plane);
      const axisA = makeLine([new THREE.Vector3(-5.2, 0.015, 0), new THREE.Vector3(5.2, 0.015, 0)], 0x28415d, 0.22);
      const axisB = makeLine([new THREE.Vector3(0, 0.015, -5.2), new THREE.Vector3(0, 0.015, 5.2)], 0x28415d, 0.22);
      scene.add(axisA, axisB);
      const barycenter = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 24, 16),
        new THREE.MeshBasicMaterial({ color: 0x9beaff })
      );
      scene.add(barycenter);
      const bodyA = sphere(0.72, 0xffc16d, 0.16, 0.08, 0xffa044);
      const bodyB = sphere(0.48, 0x9bcaff, 0.16, 0.12, 0x3b75ff);
      const bodyBMaterial = bodyB.material as THREE.MeshPhysicalMaterial;
      bodyBMaterial.map = null;
      bodyBMaterial.color.set(0x9bcaff);
      bodyBMaterial.emissive.set(0x244fbd);
      bodyBMaterial.needsUpdate = true;
      point(0xffbd70, 34, 12).position.set(-3.2, 2.5, 1.5);
      point(0x70caff, 25, 10).position.set(3.2, 1.8, -1.5);
      const velocityA = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.5, PALETTE.violet, 0.16, 0.09);
      const velocityB = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.5, PALETTE.cyan, 0.16, 0.09);
      scene.add(velocityA, velocityB);
      animated.push((t) => {
        const e = THREE.MathUtils.clamp(settings.current.eccentricity, 0, 0.8);
        const q = THREE.MathUtils.clamp(settings.current.orbitalMassRatio, 0.000001, 0.999999);
        const mean = THREE.MathUtils.clamp(settings.current.progress, 0, 1) * Math.PI * 2;
        const E = solveEccentricAnomaly(mean, e);
        const rx = orbitA * (Math.cos(E) - e);
        const rz = orbitA * Math.sqrt(1 - e * e) * Math.sin(E);
        const dx = -orbitA * Math.sin(E) / (1 - e * Math.cos(E));
        const dz = orbitA * Math.sqrt(1 - e * e) * Math.cos(E) / (1 - e * Math.cos(E));
        const ax = -q * rx, az = -q * rz;
        const bx = (1 - q) * rx, bz = (1 - q) * rz;
        updateTrack(trackA, -q, e);
        updateTrack(trackB, 1 - q, e);
        bodyA.position.set(ax, 0.03 + Math.sin(t * 1.3) * 0.018, az);
        bodyB.position.set(bx, 0.03 + Math.sin(t * 1.5 + 1) * 0.018, bz);
        bodyA.rotation.y = t * 0.22;
        bodyB.rotation.y = -t * 0.34;
        const radiusA = 0.34 + 0.42 * Math.cbrt(1 - q);
        const radiusB = 0.22 + 0.42 * Math.cbrt(q);
        bodyA.scale.setScalar(radiusA / 0.72);
        bodyB.scale.setScalar(radiusB / 0.48);
        velocityA.position.copy(bodyA.position);
        velocityA.setDirection(new THREE.Vector3(-dx, 0, -dz).normalize());
        velocityA.setLength(0.32 + Math.min(0.62, q * 1.8), 0.16, 0.09);
        velocityB.position.copy(bodyB.position);
        velocityB.setDirection(new THREE.Vector3(dx, 0, dz).normalize());
        velocityB.setLength(0.42, 0.16, 0.09);
        trackA.visible = q > 0.001;
        (trackA.material as THREE.LineBasicMaterial).opacity = q > 0.001 ? 0.78 : 0;
      });
      camera.position.set(0, 7.2, 12.4);
    } else if (variant === "black-hole") {
      const hole = blackHole(1.18); scene.add(hole);
      const disk = accretionDisk(1.48, 3.45); disk.rotation.x = Math.PI / 2.12; disk.visible = !overviewRaymarch;
      animated.push((t) => {
        const gain = Math.max(0.35, settings.current.intensity);
        // Keep the accretion plane fixed; the shader animates the flow across it.
        (disk.material as THREE.ShaderMaterial).uniforms.uTime.value = t * gain;
        hole.rotation.y = t * 0.018;
      });
      camera.position.set(0, 6.7, 12.4);
    } else if (variant === "kilonova") {
      // High-detail neutron-star photospheres with procedural surface texture,
      // layered atmosphere, turbulent corona and luminous magnetic prominences.
      const neutronCanvas = document.createElement("canvas");
      neutronCanvas.width = isLowMemory ? 1024 : 2048; neutronCanvas.height = isLowMemory ? 512 : 1024;
      const neutronCtx = neutronCanvas.getContext("2d");
      if (neutronCtx) {
        const image = neutronCtx.createImageData(neutronCanvas.width, neutronCanvas.height);
        for (let y = 0; y < neutronCanvas.height; y++) {
          for (let x = 0; x < neutronCanvas.width; x++) {
            const u = x / neutronCanvas.width, v = y / neutronCanvas.height;
            const broad = Math.sin(u * 42 + Math.sin(v * 19) * 2.4) * 0.28;
            const mid = Math.sin(v * 83 + Math.sin(u * 67) * 1.8) * 0.19;
            const fine = Math.sin(u * 211 + Math.sin(v * 173) * 2.2) * Math.sin(v * 197) * 0.12;
            const turbulence = Math.sin((u + v) * 390 + Math.sin(u * 151 - v * 127) * 2.1) * 0.07;
            const heat = THREE.MathUtils.clamp(0.58 + broad + mid + fine + turbulence, 0, 1);
            const k = (y * neutronCanvas.width + x) * 4;
            image.data[k] = 90 + heat * 155;
            image.data[k + 1] = 125 + heat * 125;
            image.data[k + 2] = 190 + heat * 65;
            image.data[k + 3] = 255;
          }
        }
        neutronCtx.putImageData(image, 0, 0);
        const hotSpot = neutronCtx.createRadialGradient(360, 210, 8, 360, 210, 170);
        hotSpot.addColorStop(0, "rgba(255,255,255,0.62)");
        hotSpot.addColorStop(0.35, "rgba(180,220,255,0.24)");
        hotSpot.addColorStop(1, "rgba(90,150,255,0)");
        neutronCtx.fillStyle = hotSpot; neutronCtx.fillRect(0, 0, 1024, 512);
      }
      const neutronTexture = new THREE.CanvasTexture(neutronCanvas);
      neutronTexture.colorSpace = THREE.SRGBColorSpace;
      neutronTexture.wrapS = THREE.RepeatWrapping;
      neutronTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      const starA = sphere(0.56, 0xb9e7ff, 0.1, 0.28, 0x3c8fff);
      const starB = sphere(0.53, 0xc9c5ff, 0.1, 0.28, 0x665bff);
      [starA, starB].forEach((star, i) => {
        const material = star.material as THREE.MeshPhysicalMaterial;
        material.map = neutronTexture;
        material.color.set(i === 0 ? 0xb8dfff : 0xc9c5ff);
        material.emissive.set(i === 0 ? 0x245bff : 0x5038d8);
        material.emissiveIntensity = 1.35;
        material.roughness = 0.24;
        material.clearcoat = 0.95;
        material.clearcoatRoughness = 0.12;
        material.needsUpdate = true;
      });
      const remnant = sphere(0.82, 0xffe0f1, 0.08, 0.18, 0xb44dff);
      const remnantMaterial = remnant.material as THREE.MeshPhysicalMaterial;
      remnantMaterial.map = neutronTexture;
      remnantMaterial.color.set(0xffd8f3);
      remnantMaterial.emissive.set(0x8f2bff);
      remnantMaterial.emissiveIntensity = 1.9;
      remnantMaterial.roughness = 0.18;
      remnantMaterial.needsUpdate = true;
      remnant.scale.setScalar(0.001);
      remnant.visible = false;

      // Faint orbital trails make the curved inspiral legible without drawing a static circle.
      const trailCount = 150;
      const trailGeometries = [new THREE.BufferGeometry(), new THREE.BufferGeometry()];
      const trailLines = trailGeometries.map((geometry, i) => {
        geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailCount * 3), 3));
        const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: i === 0 ? 0x70cfff : 0xa99aff, transparent: true, opacity: 0.34, depthWrite: false }));
        scene.add(line);
        return line;
      });

      // A real, fine spacetime fabric lies beneath the binary. Its two
      // perpendicular families of grid lines are displaced vertically by the
      // passing quadrupolar wave; this is the fabric moving, not a ring drawn
      // around the stars.
      const gridDivisions = isLowMemory ? 44 : 80;
      const gridSteps = isLowMemory ? 100 : 180;
      // Overscan well beyond the camera's maximum orbit radius so the fabric
      // continues past every screen edge instead of ending as a visible square.
      const gridHalfSize = 48;
      const gridVertexCount = (gridDivisions + 1) * gridSteps * 4;
      const gridPositionsArray = new Float32Array(gridVertexCount * 3);
      const gridBaseX = new Float32Array(gridVertexCount);
      const gridBaseZ = new Float32Array(gridVertexCount);
      let gridCursor = 0;
      const addGridVertex = (x: number, z: number) => {
        gridBaseX[gridCursor] = x;
        gridBaseZ[gridCursor] = z;
        gridPositionsArray[gridCursor * 3] = x;
        gridPositionsArray[gridCursor * 3 + 1] = 0;
        gridPositionsArray[gridCursor * 3 + 2] = z;
        gridCursor++;
      };
      for (let line = 0; line <= gridDivisions; line++) {
        const fixed = -gridHalfSize + (2 * gridHalfSize * line) / gridDivisions;
        for (let step = 0; step < gridSteps; step++) {
          const a = -gridHalfSize + (2 * gridHalfSize * step) / gridSteps;
          const b = -gridHalfSize + (2 * gridHalfSize * (step + 1)) / gridSteps;
          addGridVertex(a, fixed); addGridVertex(b, fixed);
          addGridVertex(fixed, a); addGridVertex(fixed, b);
        }
      }
      const spacetimeGrid = new THREE.BufferGeometry();
      spacetimeGrid.setAttribute("position", new THREE.BufferAttribute(gridPositionsArray, 3));
      const gridMaterial = new THREE.LineBasicMaterial({
        color: 0x73bdff, transparent: true, opacity: 0.48,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const gridWave = new THREE.LineSegments(spacetimeGrid, gridMaterial);
      gridWave.position.y = -0.82;
      gridWave.renderOrder = 1;
      scene.add(gridWave);

      // Tidal bridge particles are pulled between the stars before contact.
      const bridgeCount = isLowMemory ? 160 : 520;
      const bridgePositions = new Float32Array(bridgeCount * 3);
      const bridgeSeeds = Array.from({ length: bridgeCount }, () => ({ u: Math.random(), side: (Math.random() - 0.5) * 0.22, phase: Math.random() * Math.PI * 2 }));
      const bridgeGeometry = new THREE.BufferGeometry();
      bridgeGeometry.setAttribute("position", new THREE.BufferAttribute(bridgePositions, 3));
      const bridgeMaterial = new THREE.PointsMaterial({ color: 0xb6dcff, size: 0.035, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const bridge = new THREE.Points(bridgeGeometry, bridgeMaterial);
      scene.add(bridge);

      // Three physically distinct ejecta components: equatorial tidal tails,
      // broad shock-heated dynamical ejecta, and a lower-mass fast polar wind.
      // The particle field expands from the merger site instead of collecting
      // into a bright central sphere.
      const ejectaCount = isLowMemory ? 22000 : 180000;
      const ejectaPositions = new Float32Array(ejectaCount * 3);
      const ejectaDirections = new Float32Array(ejectaCount * 3);
      const ejectaAngles = new Float32Array(ejectaCount);
      const ejectaVertical = new Float32Array(ejectaCount);
      const ejectaPolar = new Uint8Array(ejectaCount);
      const ejectaSpeeds = new Float32Array(ejectaCount);
      const ejectaPhases = new Float32Array(ejectaCount);
      const ejectaBirth = new Float32Array(ejectaCount);
      const ejectaDepth = new Float32Array(ejectaCount);
      const ejectaClumpSeed = new Float32Array(ejectaCount);
      const ejectaComponent = new Uint8Array(ejectaCount); // 0: tidal arms, 1: shock-heated fan, 2: polar outflow
      const ejectaArm = new Float32Array(ejectaCount);
      for (let i = 0; i < ejectaCount; i++) {
        const sample = Math.random();
        const component = sample < 0.12 ? 2 : sample < 0.42 ? 0 : 1;
        const arm = Math.random() < 0.5 ? 0 : Math.PI;
        // Tidal matter is preferentially equatorial; shock ejecta occupies a
        // broad 3-D fan; the fast, low-mass wind is concentrated toward both poles.
        const angle = component === 0
          ? arm + (Math.random() - 0.5) * 0.62
          : Math.random() * Math.PI * 2;
        const y = component === 2
          ? (Math.random() < 0.5 ? -1 : 1) * (0.72 + Math.random() * 0.25)
          : component === 0
            ? (Math.random() - 0.5) * 0.42
            : (Math.random() * 1.94 - 0.97);
        ejectaComponent[i] = component;
        ejectaArm[i] = arm;
        ejectaAngles[i] = angle;
        ejectaVertical[i] = y;
        ejectaPolar[i] = component === 2 ? 1 : 0;
        const planar = Math.sqrt(Math.max(0, 1 - y * y));
        ejectaDirections[i * 3] = Math.cos(angle) * planar;
        ejectaDirections[i * 3 + 1] = y;
        ejectaDirections[i * 3 + 2] = Math.sin(angle) * planar;
        // Dimensionless visual speeds are deliberately normalized so the
        // expanding ejecta remains in the camera volume instead of disappearing
        // beyond the frame at late merger phases.
        ejectaSpeeds[i] = component === 2
          ? 1.02 + Math.random() * 0.32
          : component === 0
            ? 0.62 + Math.random() * 0.30
            : 0.76 + Math.random() * 0.42;
        ejectaPhases[i] = Math.random() * Math.PI * 2;
        // Staggered launch times and a broad radial velocity distribution turn
        // the ejecta into a persistent 3-D volume, not one thin expanding shell.
        ejectaBirth[i] = Math.random() * 0.24;
        ejectaDepth[i] = component === 0
          ? 0.58 + Math.random() * 0.42
          : 0.20 + Math.pow(Math.random(), 0.62) * 0.80;
        ejectaClumpSeed[i] = 0.72 + Math.random() * 0.58;
      }
      const ejectaColors = new Float32Array(ejectaCount * 3);
      for (let i = 0; i < ejectaCount; i++) {
        const color = new THREE.Color().setHSL(ejectaPolar[i] ? 0.53 + Math.random() * 0.10 : 0.025 + Math.random() * 0.105, ejectaPolar[i] ? 0.58 : 0.86, 0.58 + Math.random() * 0.30);
        ejectaColors[i * 3] = color.r; ejectaColors[i * 3 + 1] = color.g; ejectaColors[i * 3 + 2] = color.b;
      }
      const ejectaGeometry = new THREE.BufferGeometry();
      ejectaGeometry.setAttribute("position", new THREE.BufferAttribute(ejectaPositions, 3));
      ejectaGeometry.setAttribute("color", new THREE.BufferAttribute(ejectaColors, 3));
      const ejectaMaterial = new THREE.PointsMaterial({ color: 0xffffff, map: glowTexture, size: isLowMemory ? 0.25 : 0.34, transparent: true, opacity: 0, alphaTest: 0.001, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const ejecta = new THREE.Points(ejectaGeometry, ejectaMaterial);
      ejecta.frustumCulled = false;
      scene.add(ejecta);

      // Fine-grained ejecta: a second, much smaller grain population adds
      // visible depth between the large luminous knots. It is deliberately
      // independent of the main parcels so the blast reads as a turbulent
      // volume rather than a handful of oversized glowing dots.
      const microCount = isLowMemory ? 12000 : 76000;
      const microPositions = new Float32Array(microCount * 3);
      const microColors = new Float32Array(microCount * 3);
      const microAngle = new Float32Array(microCount);
      const microVertical = new Float32Array(microCount);
      const microSpeed = new Float32Array(microCount);
      const microDepth = new Float32Array(microCount);
      const microBirth = new Float32Array(microCount);
      const microPhase = new Float32Array(microCount);
      const microClump = new Float32Array(microCount);
      for (let i = 0; i < microCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const vertical = Math.random() * 2 - 1;
        microAngle[i] = angle;
        microVertical[i] = vertical;
        microSpeed[i] = 0.48 + Math.pow(Math.random(), 0.72) * 1.18;
        microDepth[i] = 0.68 + Math.random() * 0.58;
        microBirth[i] = Math.random() * 0.34;
        microPhase[i] = Math.random() * Math.PI * 2;
        microClump[i] = Math.random();
        const polar = Math.abs(vertical);
        const color = new THREE.Color().setHSL(
          polar > 0.72 ? 0.53 + Math.random() * 0.08 : 0.015 + Math.random() * 0.12,
          0.72 + Math.random() * 0.22,
          0.48 + Math.random() * 0.32
        );
        microColors[i * 3] = color.r;
        microColors[i * 3 + 1] = color.g;
        microColors[i * 3 + 2] = color.b;
      }
      const microGeometry = new THREE.BufferGeometry();
      microGeometry.setAttribute("position", new THREE.BufferAttribute(microPositions, 3));
      microGeometry.setAttribute("color", new THREE.BufferAttribute(microColors, 3));
      const microMaterial = new THREE.PointsMaterial({
        color: 0xffffff, map: glowTexture, size: isLowMemory ? 0.045 : 0.062,
        transparent: true, opacity: 0, alphaTest: 0.001, sizeAttenuation: true,
        vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const microEjecta = new THREE.Points(microGeometry, microMaterial);
      microEjecta.frustumCulled = false;
      scene.add(microEjecta);

      const mergerLight = point(0xb7caff, 0, 28);
      mergerLight.position.set(0, 0, 0);
      const shockShell = new THREE.Mesh(
        new THREE.SphereGeometry(1, isLowMemory ? 56 : 128, isLowMemory ? 36 : 88),
        new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
          transparent: true, side: THREE.BackSide, depthWrite: false,
          blending: THREE.AdditiveBlending, toneMapped: false,
          vertexShader: "varying vec3 vNormal; varying vec3 vView; varying vec3 vPos; void main(){ float n=sin(position.x*5.7+position.z*3.1)*sin(position.y*7.3-position.x*2.2); float m=sin(position.z*11.0+position.y*4.4+position.x*6.1); vec3 warped=position*(1.0+0.105*n+0.045*m); vec4 mv=modelViewMatrix*vec4(warped,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); vPos=warped; gl_Position=projectionMatrix*mv; }",
          fragmentShader: "uniform float uTime; uniform float uOpacity; varying vec3 vNormal; varying vec3 vView; varying vec3 vPos; void main(){ float rim=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),0.62); float cloud=sin(vPos.x*5.3+sin(vPos.z*3.2+uTime*.12)*2.0)*sin(vPos.y*6.7-vPos.z*2.4); float filaments=sin(vPos.z*13.0-uTime*.28+sin(vPos.y*9.0)*2.4)*sin(vPos.x*8.0+vPos.y*5.0); float knots=smoothstep(-.32,.58,cloud*.72+filaments*.42); vec3 hot=mix(vec3(.34,.012,.035),vec3(1.0,.56,.19),clamp(.25+knots*.82,0.0,1.0)); float alpha=rim*uOpacity*knots*(.55+.45*knots); gl_FragColor=vec4(hot,alpha); }"
        })
      );
      // A broad, ragged shock front makes the detonation read as an actual blast;
      // the separately rendered parcels remain the expanding neutron-rich matter.
      shockShell.visible = true;
      const shockRing = ring(1, 0.055, 0xffc7a2, 0);
      shockRing.rotation.x = Math.PI / 2;
      shockRing.visible = false;
      const flareCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, isLowMemory ? 40 : 88, isLowMemory ? 28 : 56),
        new THREE.MeshBasicMaterial({ color: 0xffe9ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      scene.add(flareCore);
      const kilonovaFlash = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture, color: 0xffe2b0, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }));
      kilonovaFlash.scale.set(3, 3, 1);
      kilonovaFlash.renderOrder = 8;
      scene.add(kilonovaFlash);
      const accretionDisk = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 2.35, isLowMemory ? 64 : 128),
        new THREE.MeshBasicMaterial({ color: 0x9d6bba, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      accretionDisk.rotation.x = -Math.PI / 2;
      scene.add(accretionDisk);

      animated.push((t) => {
        const p = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
        const gain = THREE.MathUtils.clamp(settings.current.intensity, 0.5, 2.5);
        const inspiral = THREE.MathUtils.smoothstep(p, 0.02, 0.72);
        const merger = THREE.MathUtils.smoothstep(p, 0.68, 0.84);
        const remnantPhase = THREE.MathUtils.smoothstep(p, 0.78, 0.98);
        const separation = 4.15 - inspiral * 3.12;
        const angularSpeed = (0.62 + inspiral * 3.5) * gain;
        const angle = t * angularSpeed + p * 5.2;
        const massSplit = 0.5;
        const radiusA = separation * (1 - massSplit);
        const radiusB = separation * massSplit;
        const tidal = THREE.MathUtils.smoothstep(p, 0.36, 0.68);
        const fade = 1 - merger;
        starA.position.set(Math.cos(angle) * radiusA, 0.025 * Math.sin(t * 2.1), Math.sin(angle) * radiusA);
        starB.position.set(-Math.cos(angle) * radiusB, -0.025 * Math.sin(t * 2.1), -Math.sin(angle) * radiusB);
        starA.rotation.set(t * 0.18, -angle, t * 0.12);
        starB.rotation.set(-t * 0.16, -angle + Math.PI, -t * 0.1);
        starA.scale.setScalar((1 + tidal * 0.08) * Math.max(0.001, fade));
        starB.scale.setScalar((1 + tidal * 0.08) * Math.max(0.001, fade));
        starA.rotation.y += 0.0015;
        starB.rotation.y -= 0.0012;

        // Rebuild short, fading orbital trails from the recent curved trajectories.
        for (let s = 0; s < 2; s++) {
          const attr = trailGeometries[s].attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < trailCount; i++) {
            const back = i / (trailCount - 1);
            const pastAngle = angle - back * 1.55;
            const pastP = Math.max(0, p - back * 0.18);
            const pastSep = 4.15 - THREE.MathUtils.smoothstep(pastP, 0.02, 0.72) * 3.12;
            const r = pastSep * 0.5;
            attr.setXYZ(i, Math.cos(pastAngle + (s ? Math.PI : 0)) * r, 0, Math.sin(pastAngle + (s ? Math.PI : 0)) * r);
          }
          attr.needsUpdate = true;
        }

        const bridgeStrength = THREE.MathUtils.smoothstep(p, 0.32, 0.56) * (1 - merger);
        bridgeMaterial.opacity = bridgeStrength * 0.78;
        for (let i = 0; i < bridgeCount; i++) {
          const seed = bridgeSeeds[i];
          const along = seed.u;
          const x = starA.position.x * (1 - along) + starB.position.x * along;
          const z = starA.position.z * (1 - along) + starB.position.z * along;
          bridgePositions[i * 3] = x;
          bridgePositions[i * 3 + 1] = seed.side + Math.sin(t * 2.4 + seed.phase) * 0.045;
          bridgePositions[i * 3 + 2] = z + Math.cos(t * 2.0 + seed.phase) * 0.045;
        }
        (bridgeGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        // The two local gravity wells follow the neutron stars. Gravitational
        // radiation is a separate, outward-moving quadrupolar wave packet whose
        // source is the binary's barycentre (the merger centre), never each particle
        // or every point of the grid.
        // Emit only after the binary has started orbiting. The source is the
        // binary barycentre; the wavefront then travels radially outward.
        // Keep one shared position-buffer handle for the entire grid update.
        const gridPositions = spacetimeGrid.attributes.position as THREE.BufferAttribute;
        const waveStart = 0.22;
        const waveTime = Math.max(0, t - waveStart);
        const waveSpeed = 2.45;
        const frontRadius = waveTime * waveSpeed;
        const waveActivity = THREE.MathUtils.smoothstep(waveTime, 0.02, 0.48)
          * (0.82 + 0.18 * THREE.MathUtils.smoothstep(p, 0.22, 0.78));
        for (let v = 0; v < gridVertexCount; v++) {
          const x = gridBaseX[v], z = gridBaseZ[v];
          const dxA = x - starA.position.x, dzA = z - starA.position.z;
          const dxB = x - starB.position.x, dzB = z - starB.position.z;
          const gravityWellA = -1.12 * Math.exp(-(dxA * dxA + dzA * dzA) / 1.65);
          const gravityWellB = -1.08 * Math.exp(-(dxB * dxB + dzB * dzB) / 1.55);
          const radius = Math.sqrt(x * x + z * z);
          const theta = Math.atan2(z, x);
          const quadrupole = Math.cos(2 * (theta - angle));
          // A smooth causal front prevents the entire grid from waving at once.
          // Behind it, several phase harmonics make one continuous wave train.
          const phase = (radius - frontRadius) * 3.35;
          const frontGate = 1 - THREE.MathUtils.smoothstep(
            radius, Math.max(0, frontRadius - 0.52), frontRadius + 0.52
          );
          const sourceCore = THREE.MathUtils.smoothstep(radius, 0, 0.34);
          const propagation = waveActivity * frontGate * sourceCore;
          const carrier = Math.sin(phase)
            + 0.30 * Math.sin(phase * 2.0 + 0.38)
            + 0.10 * Math.sin(phase * 3.0 + 0.76);
          const crossPolarization = Math.sin(2 * (theta - angle));
          const polarization = quadrupole * carrier
            + crossPolarization * Math.sin(phase + Math.PI * 0.5) * 0.28;
          const radialDecay = 1 / Math.sqrt(1 + radius * 0.035);
          const waveStrain = polarization * propagation * radialDecay * 0.88;
          gridPositions.setY(v, gravityWellA + gravityWellB + waveStrain);
        }
        gridPositions.needsUpdate = true;
        gridMaterial.opacity = 0.48 + waveActivity * 0.16;

        // Kilonova detonation: a sudden, centre-originating 3-D launch.
        // This is deliberately not a spherical shell: the shock-heated debris
        // breaks into broad asymmetric plumes, turbulent filaments and knots,
        // while tidal arms and the fast polar component remain distinct.
        // Borrow the supernovaEjecta approach from Nebula Dust Engine:
        // layered ejecta, clump-weighted density, staggered outflow and long plumes.
        // The full detonation now occupies the final 28.5% of the simulation
        // timeline instead of being compressed into the brief 0.715–0.805 window.
        const detonationProgress = THREE.MathUtils.clamp((p - 0.715) / 0.285, 0, 1);
        const ejectaAge = detonationProgress;
        const ejectaStrength = THREE.MathUtils.smoothstep(p, 0.70, 0.775);
        const expansionClock = Math.pow(detonationProgress, 1.22);
        ejectaMaterial.opacity = ejectaStrength * 0.96;
        const asymmetry = THREE.MathUtils.clamp(settings.current.eccentricity, 0, 0.8);
        for (let i = 0; i < ejectaCount; i++) {
          const component = ejectaComponent[i];
          const seed = ejectaPhases[i];
          const baseAngle = ejectaAngles[i];
          const speed = ejectaSpeeds[i];
          const bornAt = ejectaBirth[i] * 0.72;
          if (detonationProgress < bornAt) {
            ejectaPositions[i * 3] = 1000;
            ejectaPositions[i * 3 + 1] = 1000;
            ejectaPositions[i * 3 + 2] = 1000;
            continue;
          }
          const particleAge = THREE.MathUtils.clamp(
            (detonationProgress - bornAt) / Math.max(0.001, 1 - bornAt), 0, 1
          );
          const age = expansionClock * particleAge * speed;
          const depth = ejectaDepth[i];
          const densityNoise = Math.sin(baseAngle * 5.7 + ejectaVertical[i] * 7.3 + seed * 0.7)
            * Math.sin(baseAngle * 11.3 - seed * 1.4)
            + 0.48 * Math.cos(ejectaVertical[i] * 17.0 + seed * 2.1);
          const densityClump = THREE.MathUtils.clamp(
            ejectaClumpSeed[i] * (0.78 + densityNoise * 0.22), 0.34, 1.72
          );
          const armDirection = ejectaArm[i] === 0 ? 1 : -1;
          const clump = 1
            + 0.26 * Math.sin(baseAngle * 6.0 + seed * 0.8)
            + 0.18 * Math.sin(baseAngle * 13.0 - seed * 0.55)
            + 0.10 * Math.cos(seed * 2.7 + baseAngle * 19.0);
          const turbulenceA = Math.sin(seed * 3.1 + t * 2.8 + age * 1.7);
          const turbulenceB = Math.cos(seed * 1.9 - t * 2.1 + age * 2.4);
          const turbulenceC = Math.sin(baseAngle * 9.0 + seed + t * 1.4);
          const twist = (component === 0 ? 1.55 : component === 1 ? 0.72 : 0.16)
            * Math.sqrt(Math.max(0, ejectaAge));
          const angle = baseAngle + armDirection * twist * (0.5 + ejectaAge * 2.4)
            + turbulenceA * 0.16 * ejectaAge;
          if (component === 0) {
            // Equatorial tidal tails: two long, ragged, twisting streams.
            const armFan = 1 + 0.24 * Math.sin(baseAngle * 8 + seed)
              + 0.16 * Math.cos(baseAngle * 15 - seed * 0.6);
            const r = age * 25.0 * depth * densityClump * clump * armFan;
            const vertical = ejectaVertical[i] * 0.42
              + turbulenceB * ejectaAge * 0.10;
            const planar = Math.sqrt(Math.max(0, 1 - vertical * vertical));
            ejectaPositions[i * 3] = Math.cos(angle) * r * planar;
            ejectaPositions[i * 3 + 1] = vertical * r * 0.46;
            ejectaPositions[i * 3 + 2] = Math.sin(angle) * r * planar;
          } else if (component === 1) {
            // Main dynamical blast: launch parcels in all 3-D directions,
            // but concentrate them into irregular broad lobes rather than a
            // uniform ball. Multiple turbulent offsets keep the plume ragged.
            const lobe = 1 + 0.48 * Math.cos(baseAngle - 0.72)
              + 0.28 * Math.sin(baseAngle * 3.0 + seed * 0.7)
              + 0.18 * Math.cos(baseAngle * 5.0 - seed);
            const vertical = THREE.MathUtils.clamp(
              ejectaVertical[i] * (1.0 + asymmetry * 0.42)
                + turbulenceB * ejectaAge * 0.22
                + turbulenceC * ejectaAge * 0.10,
              -0.985, 0.985
            );
            const planar = Math.sqrt(Math.max(0, 1 - vertical * vertical));
            const radial = age * 34.0 * depth * densityClump * clump * Math.max(0.18, lobe);
            const sideways = age * ejectaAge * (turbulenceA * 1.35 + turbulenceC * 0.75);
            ejectaPositions[i * 3] = Math.cos(angle) * radial * planar
              + Math.cos(angle + Math.PI / 2) * sideways;
            ejectaPositions[i * 3 + 1] = vertical * radial
              + turbulenceA * age * ejectaAge * 0.72;
            ejectaPositions[i * 3 + 2] = Math.sin(angle) * radial * planar
              + Math.sin(angle + Math.PI / 2) * sideways;
          } else {
            // Fast bipolar neutron-rich wind, punching through both poles.
            const sign = Math.sign(ejectaVertical[i]) || 1;
            const cone = 0.24 + age * 1.75;
            const polarAngle = baseAngle + turbulenceC * 0.18;
            const radial = age * 36.0 * depth * densityClump * (0.88 + 0.12 * clump);
            const vertical = sign * Math.min(0.998, 0.84 + age * 0.13);
            const planar = Math.sqrt(Math.max(0, 1 - vertical * vertical));
            ejectaPositions[i * 3] = Math.cos(polarAngle) * (cone + radial * planar);
            ejectaPositions[i * 3 + 1] = sign * radial * vertical;
            ejectaPositions[i * 3 + 2] = Math.sin(polarAngle) * (cone + radial * planar);
          }
        }
        (ejectaGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        // Fine grains lag and overtake the bright knots at different speeds.
        // Multi-frequency lateral drift and angular density modulation create
        // torn filaments, cavities and compact clumps throughout the ejecta.
        const microAgeClock = Math.pow(detonationProgress, 1.16);
        microMaterial.opacity = ejectaStrength * 0.72;
        for (let i = 0; i < microCount; i++) {
          const bornAt = microBirth[i] * 0.82;
          if (detonationProgress < bornAt) {
            microPositions[i * 3] = 1000;
            microPositions[i * 3 + 1] = 1000;
            microPositions[i * 3 + 2] = 1000;
            continue;
          }
          const age = THREE.MathUtils.clamp(
            (detonationProgress - bornAt) / Math.max(0.001, 1 - bornAt), 0, 1
          );
          const angle0 = microAngle[i];
          const vertical0 = microVertical[i];
          const phase = microPhase[i];
          const clumpWave = Math.sin(angle0 * 7.0 + phase * 0.8)
            * Math.cos(vertical0 * 13.0 - phase)
            + 0.38 * Math.sin(angle0 * 17.0 + vertical0 * 9.0);
          const density = 0.78 + 0.22 * Math.max(0.12, microClump[i] + clumpWave * 0.24);
          const radius = microAgeClock * age * microSpeed[i] * microDepth[i] * density * 31.0;
          const twist = angle0 + Math.sin(phase + t * 0.42) * age * 0.26
            + Math.sin(vertical0 * 8.0 + phase) * age * 0.12;
          const planar = Math.sqrt(Math.max(0, 1 - vertical0 * vertical0));
          const turbulence1 = Math.sin(phase + t * 1.7 + age * 8.0);
          const turbulence2 = Math.cos(phase * 1.7 - t * 1.25 + age * 11.0);
          const turbulence3 = Math.sin(angle0 * 5.0 + vertical0 * 12.0 + t * 0.7);
          const filament = 1 + 0.22 * Math.sin(angle0 * 5.0 + phase)
            + 0.12 * Math.cos(angle0 * 13.0 - phase * 0.7);
          const sideways = radius * age * (turbulence1 * 0.055 + turbulence3 * 0.035);
          microPositions[i * 3] = Math.cos(twist) * planar * radius * filament
            - Math.sin(twist) * sideways;
          microPositions[i * 3 + 1] = vertical0 * radius * (0.86 + asymmetry * 0.18)
            + turbulence2 * radius * age * 0.045;
          microPositions[i * 3 + 2] = Math.sin(twist) * planar * radius * filament
            + Math.cos(twist) * sideways;
        }
        (microGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        const flare = THREE.MathUtils.smoothstep(p, 0.70, 0.77)
          * (1 - THREE.MathUtils.smoothstep(p, 0.88, 0.98));
        const shellRadius = 1.8 + expansionClock * 22.0;
        shockShell.visible = ejectaStrength > 0.01;
        shockShell.position.set(0, 0.06, 0);
        shockShell.scale.set(shellRadius, shellRadius * 0.82, shellRadius);
        (shockShell.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
        (shockShell.material as THREE.ShaderMaterial).uniforms.uOpacity.value = ejectaStrength * 0.78;
        shockRing.visible = false;
        (shockRing.material as THREE.MeshBasicMaterial).opacity = 0;
        // A brief compact shock flash is secondary; the visible kilonova is the
        // expanding radioactive ejecta, not a giant glowing ball at the origin.
        flareCore.scale.setScalar(0.10 + flare * 3.4);
        (flareCore.material as THREE.MeshBasicMaterial).opacity = flare * 0.92;
        kilonovaFlash.position.set(0, 0.06, 0);
        kilonovaFlash.scale.setScalar(2.8 + flare * 20.0);
        kilonovaFlash.material.opacity = flare * 0.72;
        remnant.scale.setScalar(0.001 + remnantPhase * 0.56);
        remnant.rotation.set(0.08 * Math.sin(t * 0.8), t * (0.8 + remnantPhase * 1.5), 0.04 * Math.cos(t * 0.6));
        remnant.visible = p > 0.73;
        // A faint, compact residual torus may remain, but it must not read as
        // the main event or hide the expanding ejecta.
        accretionDisk.material.opacity = THREE.MathUtils.smoothstep(p, 0.78, 0.94) * 0.055;
        accretionDisk.scale.setScalar(0.48 + remnantPhase * 0.42);
        mergerLight.intensity = 150 * Math.pow(Math.max(0, 1 - Math.abs(p - 0.79) / 0.24), 2) + ejectaStrength * 38;
      });
      camera.fov = 54;
      camera.updateProjectionMatrix();
      camera.position.set(0, 16.5, 44);
    } else if (variant === "binary-orbit" || variant === "neutron-stars" || variant === "star-collision" || variant === "precession") {
      const isNeutron = variant === "neutron-stars";
      const isKilonova = variant === "kilonova";
      const isCollision = variant === "star-collision";
      const isPrecession = variant === "precession";
      const orbit = new THREE.EllipseCurve(0, 0, 4.0, 2.7, 0, Math.PI * 2, false, 0);
      if (!isCollision) {
        const points = orbit.getPoints(220).map(p => new THREE.Vector3(p.x, 0, p.y));
        scene.add(makeLine(points, isPrecession ? PALETTE.amber : PALETTE.cyan, 0.5));
      }
      const orbit2 = orbit.getPoints(220).map(p => new THREE.Vector3(p.x * 0.74, 0.04, p.y * 0.74));
      if (isPrecession) {
        const precessingTrack = makeLine(orbit2, PALETTE.violet, 0.55, true);
        scene.add(precessingTrack);
        animated.push((t) => { precessingTrack.rotation.y = t * 0.008; });
      }
      const a = sphere(isNeutron || isKilonova ? 0.52 : isCollision ? 0.98 : 0.8, isKilonova ? 0xd9efff : isNeutron ? 0xb9e7ff : 0xffc16d, 0.18, 0.3, isKilonova ? 0x6fbdff : isCollision ? 0xff6b22 : 0x2e8dff);
      const b = sphere(isNeutron || isKilonova ? 0.48 : isCollision ? 0.82 : 0.68, isKilonova ? 0xc2d5ff : isNeutron ? 0x9aafff : 0xff814c, 0.2, 0.25, isKilonova ? 0x7d8fff : isCollision ? 0xff351c : 0x6b42ff);
      point(0x80caff, 24, 8);
      const waveRings = [ring(3.8, 0.018, PALETTE.cyan, 0.35), ring(4.5, 0.012, PALETTE.violet, 0.22)];
      waveRings.forEach((r) => { r.rotation.x = Math.PI / 2; r.scale.setScalar(0.2); r.visible = !isNeutron; });
      // Retarded quadrupolar strain emitted by the binary barycentre.
      // The wavefront propagates radially outward; it is not attached to either star.
      const gwLines: THREE.Line[] = [];
      const gwBase: Array<{ x: number; z: number }> = [];
      const gwDivisions = isLowMemory ? 28 : 44;
      if (isNeutron) {
        const samples = isLowMemory ? 44 : 72;
        const extent = 9.5;
        for (let axis = 0; axis < 2; axis++) {
          for (let row = 0; row <= gwDivisions; row++) {
            const fixed = -extent + 2 * extent * row / gwDivisions;
            const points: THREE.Vector3[] = [];
            const base: Array<{ x: number; z: number }> = [];
            for (let j = 0; j <= samples; j++) {
              const v = -extent + 2 * extent * j / samples;
              const x = axis === 0 ? v : fixed;
              const z = axis === 0 ? fixed : v;
              points.push(new THREE.Vector3(x, -0.72, z));
              base.push({ x, z });
            }
            scene.add(makeLine(points, axis === 0 ? 0x64cfff : 0xa28cff, 0.26));
            gwLines.push(scene.children[scene.children.length - 1] as THREE.Line);
            gwBase.push(...base);
          }
        }
      }

      if (isCollision || isNeutron || isKilonova) {
        // Full staged merger: tidal deformation, first contact, shock breakout,
        // ejecta and a hot rotating remnant. The phase is driven by the lab clock.
        const remnant = sphere(1.0, isKilonova ? 0xe6c8ff : 0xffa34d, 0.16, 0.08, isKilonova ? 0x8b6dff : 0xff5b18);
        remnant.scale.setScalar(0.001);
        const shock = ring(1, 0.055, 0xffe0ad, 0);
        shock.position.y = 0.02;
        if (isNeutron) shock.visible = false;
        const shockShell = new THREE.Mesh(
          new THREE.SphereGeometry(1, isLowMemory ? 40 : 112, isLowMemory ? 24 : 72),
          new THREE.ShaderMaterial({
            uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
            transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
            vertexShader: 'varying vec3 vNormal; varying vec3 vView; varying vec3 vPosition; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); vPosition=position; gl_Position=projectionMatrix*mv; }',
            fragmentShader: 'uniform float uOpacity; uniform float uTime; varying vec3 vNormal; varying vec3 vView; varying vec3 vPosition; void main(){ float rim=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),1.15); float turbulence=0.58+0.42*sin(vPosition.y*24.0+uTime*5.2+sin(vPosition.x*17.0-uTime)*2.4); vec3 c=mix(vec3(1.0,0.16,0.025),vec3(1.0,0.9,0.58),turbulence); gl_FragColor=vec4(c,rim*uOpacity*turbulence); }',
          })
        );
        scene.add(shockShell);
        const debrisCount = isLowMemory ? 360 : 1500;
        const debrisPositions = new Float32Array(debrisCount * 3);
        const debrisDirections = new Float32Array(debrisCount * 3);
        const debrisSpeeds = new Float32Array(debrisCount);
        const debrisPhases = new Float32Array(debrisCount);
        for (let i = 0; i < debrisCount; i++) {
          const component = Math.random();
          const y = isKilonova ? (Math.random() - 0.5) * 0.62
            : isNeutron && component < 0.62 ? (Math.random() - 0.5) * 0.38
            : isNeutron && component > 0.9 ? (Math.random() < 0.5 ? -1 : 1) * (0.84 + Math.random() * 0.14)
            : Math.random() * 1.2 - 0.6;
          const angle = isNeutron && component < 0.62
            ? (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.72
            : Math.random() * Math.PI * 2;
          const planar = Math.sqrt(1 - y * y);
          debrisDirections[i * 3] = Math.cos(angle) * planar;
          debrisDirections[i * 3 + 1] = y;
          debrisDirections[i * 3 + 2] = Math.sin(angle) * planar;
          debrisSpeeds[i] = 1.0 + Math.random() * (isKilonova ? 3.8 : 4.8);
          debrisPhases[i] = Math.random() * Math.PI * 2;
        }
        const debrisGeometry = new THREE.BufferGeometry();
        debrisGeometry.setAttribute("position", new THREE.BufferAttribute(debrisPositions, 3));
        const debrisMaterial = new THREE.PointsMaterial({ color: isKilonova ? 0xd6b5ff : 0xffb36c, size: isKilonova ? 0.075 : 0.085, transparent: true, opacity: 0, sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false });
        const debris = new THREE.Points(debrisGeometry, debrisMaterial);
        scene.add(debris);
        const burstLight = point(isKilonova ? 0xb9caff : 0xff8a3d, 0, 22);
        burstLight.position.set(0, 0.3, 0);
        const corona = ring(1.25, 0.035, isKilonova ? 0x9d8dff : 0xff713f, 0);
        corona.rotation.x = Math.PI / 2;
        if (isNeutron) corona.visible = false;
        const plumeA = new THREE.Mesh(new THREE.ConeGeometry(isKilonova ? 0.19 : 0.32, 2.8, 32, 1, true), new THREE.MeshBasicMaterial({ color: isKilonova ? 0x76bfff : 0xffa35b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
        const plumeB = plumeA.clone();
        plumeA.position.set(0, 1.65, 0);
        plumeB.position.set(0, -1.65, 0);
        plumeB.rotation.z = Math.PI;
        scene.add(plumeA, plumeB);
        animated.push((t) => {
          const p = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
          const approach = THREE.MathUtils.smoothstep(p, 0.02, 0.62);
          const impact = THREE.MathUtils.smoothstep(p, 0.56, 0.73);
          const remnantPhase = THREE.MathUtils.smoothstep(p, 0.72, 0.96);
          const separation = isNeutron || isKilonova ? 3.4 - approach * 2.4 : 4.35 - approach * 2.55;
          const tidal = THREE.MathUtils.smoothstep(p, 0.34, 0.62);
          const merge = THREE.MathUtils.smoothstep(p, 0.68, 0.88);
          const pulse = Math.pow(Math.max(0, 1 - Math.abs(p - 0.72) / 0.12), 2);
          a.position.set(-separation * 0.5, Math.sin(t * 1.7) * 0.025, Math.sin(t * 0.65) * 0.07);
          b.position.set(separation * 0.5, -Math.sin(t * 1.7) * 0.025, -Math.sin(t * 0.65) * 0.07);
          a.rotation.set(t * 0.13, t * 0.28, Math.sin(t * 0.55) * 0.035);
          b.rotation.set(-t * 0.11, -t * 0.24, -Math.sin(t * 0.5) * 0.035);
          const fadeStars = Math.max(0.001, 1 - merge);
          const tidalStretch = 1 + tidal * 0.24;
          a.scale.set(0.98 * tidalStretch * fadeStars, 0.98 / Math.sqrt(tidalStretch) * fadeStars, 0.98 / Math.sqrt(tidalStretch) * fadeStars);
          b.scale.set(0.82 * tidalStretch * fadeStars, 0.82 / Math.sqrt(tidalStretch) * fadeStars, 0.82 / Math.sqrt(tidalStretch) * fadeStars);
          remnant.scale.setScalar(0.001 + remnantPhase * 1.3);
          remnant.rotation.y = t * 0.72;
          remnant.rotation.z = Math.sin(t * 0.8) * 0.1;
          remnant.position.y = Math.sin(t * 1.3) * 0.045;
          shock.scale.setScalar(0.12 + impact * (0.55 + Math.max(0, p - 0.68) * 10));
          (shock.material as THREE.MeshBasicMaterial).opacity = impact * (1 - remnantPhase * 0.42) * 0.92;
          const shellScale = 0.16 + impact * (0.8 + Math.max(0, p - 0.69) * 13);
          shockShell.scale.set(shellScale, shellScale * 0.82, shellScale);
          shockShell.position.y = Math.sin(t * 0.7) * 0.035;
          const shockMaterial = shockShell.material as THREE.ShaderMaterial;
          shockMaterial.uniforms.uOpacity.value = impact * (1 - remnantPhase * 0.45) * 0.62;
          shockMaterial.uniforms.uTime.value = t;
          const ejecta = THREE.MathUtils.smoothstep(p, 0.68, 0.84) * (1 - remnantPhase * 0.18);
          debrisMaterial.opacity = ejecta * 0.95;
          const ejectaAge = THREE.MathUtils.clamp((p - 0.68) / 0.32, 0, 1);
          for (let i = 0; i < debrisCount; i++) {
            const born = debrisPhases[i] * 0.28;
            const age = THREE.MathUtils.clamp((ejectaAge - born) / Math.max(0.001, 1 - born), 0, 1);
            const angle0 = Math.atan2(debrisDirections[i * 3 + 2], debrisDirections[i * 3]);
            const vertical0 = debrisDirections[i * 3 + 1];
            const tidal = isNeutron && i % 5 < 3;
            const polar = isNeutron && i % 11 === 0;
            const arm = i % 2 === 0 ? 1 : -1;
            const twist = tidal ? arm * age * 0.82 : age * 0.12;
            const angle = angle0 + twist + Math.sin(debrisPhases[i] + t * 0.7) * age * 0.08;
            const vertical = polar ? Math.sign(vertical0 || 1) * 0.94 : tidal ? vertical0 * 0.34 : vertical0;
            const planar = Math.sqrt(Math.max(0, 1 - vertical * vertical));
            const clump = 0.78 + 0.22 * Math.sin(angle0 * 7 + debrisPhases[i]);
            const radius = age * debrisSpeeds[i] * (tidal ? 4.6 : polar ? 4.0 : 3.7) * clump;
            const lateral = tidal ? Math.sin(age * 5 + debrisPhases[i]) * age * 0.28 : 0;
            debrisPositions[i * 3] = Math.cos(angle) * radius * planar - Math.sin(angle) * lateral;
            debrisPositions[i * 3 + 1] = vertical * radius * (polar ? 1 : 0.82);
            debrisPositions[i * 3 + 2] = Math.sin(angle) * radius * planar + Math.cos(angle) * lateral;
          }
          (debrisGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          burstLight.intensity = 85 * pulse + 28 * impact * (1 - remnantPhase * 0.6);
          corona.scale.setScalar(0.65 + impact * 1.7 + pulse * 0.7);
          (corona.material as THREE.MeshBasicMaterial).opacity = impact * (1 - remnantPhase * 0.5) * 0.72;
          const plumeOpacity = impact * (1 - remnantPhase * 0.6) * (isKilonova ? 0.46 : 0.32);
          (plumeA.material as THREE.MeshBasicMaterial).opacity = plumeOpacity;
          (plumeB.material as THREE.MeshBasicMaterial).opacity = plumeOpacity;
          plumeA.scale.set(1 + impact * 1.8, 0.25 + impact * 0.95, 1 + impact * 1.8);
          plumeB.scale.copy(plumeA.scale);
          waveRings.forEach((r, i) => {
            const wave = THREE.MathUtils.clamp((p - 0.68) * (1.7 + i * 0.35), 0, 1);
            r.scale.setScalar(0.12 + wave * (1.1 + i * 0.55));
            (r.material as THREE.MeshBasicMaterial).opacity = impact * (1 - wave) * 0.48;
          });
        });
      } else {
        animated.push((t) => {
          const e = Math.min(0.82, Math.max(0, settings.current.eccentricity));
          const progress = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
          const chirp = isNeutron ? (0.55 + approach * 2.65) : 0.38;
          const angle = isNeutron ? t * chirp + approach * 4.2 : (t + progress * 10) * 0.38;
          const sep = isNeutron ? Math.max(1.25, 3.4 - progress * 2.15) : 3.4;
          const x = Math.cos(angle) * sep;
          const z = Math.sin(angle) * sep * (1 - e * 0.45);
          a.position.set(-x * 0.5, Math.sin(t * 2) * 0.08, -z * 0.5);
          b.position.set(x * 0.5, -Math.sin(t * 2) * 0.08, z * 0.5);
          a.scale.setScalar(isNeutron ? 1 : 1 + Math.max(0, Math.sin(t * 1.4)) * 0.025);
          b.scale.setScalar(isNeutron ? 1 : 1 + Math.max(0, Math.cos(t * 1.3)) * 0.025);
          if (isNeutron) {
            const elapsed = Math.max(0, t - 0.12);
            const waveSpeed = 0.55;
            const orbitalRate = 0.72 + approach * 2.6;
            let lineIndex = 0;
            for (let axis = 0; axis < 2; axis++) {
              for (let row = 0; row <= gwDivisions; row++) {
                const line = gwLines[lineIndex];
                if (!line) { lineIndex++; continue; }
                const attr = line.geometry.attributes.position as THREE.BufferAttribute;
                for (let j = 0; j < attr.count; j++) {
                  const base = gwBase[lineIndex * attr.count + j]!;
                  const radius = Math.hypot(base.x, base.z);
                  const retarded = elapsed - radius / waveSpeed;
                  const causal = THREE.MathUtils.smoothstep(retarded, 0, 0.16);
                  const theta = Math.atan2(base.z, base.x);
                  const phase = 2 * (theta - (orbitalRate * retarded));
                  const decay = 1 / Math.sqrt(1 + radius * 0.12);
                  const strain = 0.13 * settings.current.intensity * causal * Math.sin(phase) * decay;
                  attr.setY(j, -0.72 + strain);
                }
                attr.needsUpdate = true;
                lineIndex++;
              }
            }
          } else {
            waveRings.forEach((r, i) => {
              const pulse = ((t * 0.22 + i * 0.45) % 1);
              r.scale.setScalar(0.42 + pulse * 0.72);
              (r.material as THREE.MeshBasicMaterial).opacity = 0.38 * (1 - pulse);
            });
          }
        });
      }
      if (isPrecession) camera.position.set(0, 8.5, 13.4);
      if (isCollision || isKilonova) camera.position.set(0, 6.4, 13.8);
    } else if (variant === "pulsar") {
      const pulsar = new THREE.Group();
      scene.add(pulsar);
      const star = sphere(0.62, 0xb9e6ff, 0.08, 0.28, 0x3c8fff);
      pulsar.add(star);
      const magneticAxis = new THREE.Group();
      pulsar.add(magneticAxis);
      const beamMaterial = new THREE.MeshPhysicalMaterial({ color: 0x75d9ff, emissive: 0x168cff, emissiveIntensity: 2.1, transparent: true, opacity: 0.23, roughness: 0.18, metalness: 0.05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const makeTaperedBeam = (direction: 1 | -1) => {
        const vertices: number[] = [], indices: number[] = [];
        const rings = 48, sides = 32, length = 4.7;
        for (let j = 0; j <= rings; j++) {
          const u = j / rings, y = direction * (0.48 + u * length);
          const radius = 0.055 + Math.pow(u, 1.25) * (0.56 + settings.current.eccentricity * 0.25);
          for (let k = 0; k <= sides; k++) {
            const a = k / sides * Math.PI * 2;
            vertices.push(Math.cos(a) * radius, y, Math.sin(a) * radius);
          }
        }
        for (let j = 0; j < rings; j++) for (let k = 0; k < sides; k++) {
          const a = j * (sides + 1) + k, b = a + sides + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setIndex(indices); geometry.computeVertexNormals();
        return new THREE.Mesh(geometry, beamMaterial.clone());
      };
      const beamNorth = makeTaperedBeam(1), beamSouth = makeTaperedBeam(-1);
      magneticAxis.add(beamNorth, beamSouth);
      const fieldGroup = new THREE.Group(); pulsar.add(fieldGroup);
      for (let i = 0; i < 12; i++) {
        const az = i * Math.PI / 6;
        const points = Array.from({ length: 100 }, (_, j) => {
          const u = j / 99, theta = (u - 0.5) * Math.PI * 1.88;
          const r = 0.68 + 2.05 * Math.pow(Math.sin(Math.abs(theta) * 0.5), 2);
          return new THREE.Vector3(Math.cos(az) * r * Math.cos(theta), r * Math.sin(theta), Math.sin(az) * r * Math.cos(theta));
        });
        const curve = new THREE.CatmullRomCurve3(points);
        const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.012, 6, false), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x6cbdff : 0xb1eaff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false }));
        fieldGroup.add(line);
      }
      const pulseShells = Array.from({ length: 4 }, (_, i) => {
        const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x69aaff : 0xa9eaff, wireframe: true, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(shell); return shell;
      });
      const polarGlow = point(0x65baff, 58, 13); polarGlow.position.set(0, 2.3, 0);
      animated.push((t) => {
        const spin = 0.7 + settings.current.intensity * 0.9;
        const tilt = settings.current.eccentricity * 0.95;
        star.rotation.y = t * spin; star.rotation.z = Math.sin(t * spin * 0.4) * 0.035;
        magneticAxis.rotation.set(tilt, t * spin, 0.16 + tilt * 0.35);
        fieldGroup.rotation.copy(magneticAxis.rotation);
        const pulse = 0.5 + 0.5 * Math.sin(t * spin * 5.5);
        [beamNorth, beamSouth].forEach((beam) => {
          const material = beam.material as THREE.MeshPhysicalMaterial;
          material.opacity = 0.12 + pulse * 0.18 * settings.current.intensity;
          material.emissiveIntensity = 1.1 + pulse * 2.2;
        });
        pulseShells.forEach((shell, i) => {
          const q = (t * 0.18 + i * 0.25) % 1;
          shell.scale.setScalar(0.9 + q * 3.8);
          (shell.material as THREE.MeshBasicMaterial).opacity = (1 - q) * 0.13;
        });
        polarGlow.intensity = 38 + pulse * 28;
      });
      camera.position.set(0, 6.2, 14.2);
    } else if (variant === "black-hole-merger") {
      const binary = new THREE.Group(); scene.add(binary);
      const rA = 1.36;
      const rB = 0.98 + THREE.MathUtils.clamp(settings.current.orbitalMassRatio, 0.1, 0.9) * 0.62;
      const holeA = blackHole(rA);
      const holeB = blackHole(rB);
      const diskA = accretionDisk(1.68, 3.1); diskA.rotation.x = Math.PI / 2.08;
      const diskB = accretionDisk(1.34, 2.62); diskB.rotation.x = Math.PI / 2.04;
      binary.add(holeA, holeB, diskA, diskB);
      const remnant = blackHole(1.78); remnant.scale.setScalar(0.001);
      const remnantDisk = accretionDisk(2.08, 4.25); remnantDisk.rotation.x = Math.PI / 2.1; remnantDisk.scale.setScalar(0.001);
      const addDiskHotspots=(disk:THREE.Mesh,seed:number)=>{const result:THREE.Mesh[]=[];for(let i=0;i<(isLowMemory?18:42);i++){const a=i*2.39996+seed,r=1.72+(i%13)/13*1.0,hot=new THREE.Mesh(new THREE.SphereGeometry(0.026+(i%3)*0.011,8,6),new THREE.MeshBasicMaterial({color:i%5===0?0xffe7c2:i%5===1?0xffa56c:0x9caebd,transparent:true,opacity:0.48,blending:THREE.AdditiveBlending,depthWrite:false}));hot.position.set(Math.cos(a)*r,Math.sin(a)*r,0.018);disk.add(hot);result.push(hot);}return result;};
      const hotspotsA=addDiskHotspots(diskA,0.4),hotspotsB=addDiskHotspots(diskB,1.7),hotspotsRemnant=addDiskHotspots(remnantDisk,2.9);
      const gridGroup = new THREE.Group(); scene.add(gridGroup);
      const gridLines: THREE.Line[] = [];
      for (let axis = 0; axis < 2; axis++) for (let i = -12; i <= 12; i++) {
        const pts = Array.from({ length: 97 }, (_, j) => {
          const q = -7.2 + j / 96 * 14.4;
          return axis === 0 ? new THREE.Vector3(q, 0, i * 0.6) : new THREE.Vector3(i * 0.6, 0, q);
        });
        const line = makeLine(pts, 0x36bfff, 0.22);
        gridGroup.add(line); gridLines.push(line);
      }
      point(0xffb77e, 18, 14).position.set(0, 1.2, 0);
      animated.push((t) => {
        const p = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
        const inspiral = THREE.MathUtils.smoothstep(p, 0.04, 0.92);
        const finalRing = THREE.MathUtils.smoothstep(p, 0.82, 0.98);
        const angle = t * (0.5 + inspiral * 2.8) + p * 14;
        const separation = 4.5 * (1 - inspiral) / (0.8 + settings.current.intensity * 0.25) + 0.12;
        const ax = Math.cos(angle) * separation * 0.5, az = Math.sin(angle) * separation * 0.5;
        const bx = -ax, bz = -az;
        const massRatio = THREE.MathUtils.clamp(settings.current.orbitalMassRatio, 0.1, 0.9);
        holeA.position.set(ax, 0, az); holeB.position.set(bx, 0, bz);
        holeB.scale.setScalar(1 - finalRing * 0.98);
        diskA.position.copy(holeA.position); diskB.position.copy(holeB.position);
        diskA.rotation.z = angle; diskB.rotation.z = angle + Math.PI;
        (diskA.material as THREE.ShaderMaterial).uniforms.uTime.value = t * 1.4;
        (diskB.material as THREE.ShaderMaterial).uniforms.uTime.value = t * 1.7;
        holeA.scale.setScalar(1 - finalRing * 0.98);
        remnant.scale.setScalar(0.001 + finalRing * 1.08); remnant.position.set(0, 0, 0);
        remnantDisk.scale.setScalar(0.001 + finalRing); remnantDisk.position.set(0, 0, 0);
        (remnantDisk.material as THREE.ShaderMaterial).uniforms.uTime.value = t * 1.8;
        hotspotsA.forEach((hot,i)=>{const a=i*2.39996+t*(0.62+0.7/(1+i%7)),r=1.72+(i%13)/13*1.0;hot.position.set(Math.cos(a)*r,Math.sin(a)*r,0.018);hot.scale.setScalar(0.65+0.55*(0.5+0.5*Math.sin(t*2+i)));});
        hotspotsB.forEach((hot,i)=>{const a=i*2.39996-t*(0.7+0.65/(1+i%6)),r=1.38+(i%11)/11*1.08;hot.position.set(Math.cos(a)*r,Math.sin(a)*r,0.018);hot.scale.setScalar(0.65+0.55*(0.5+0.5*Math.sin(t*2.3+i)));});
        hotspotsRemnant.forEach((hot,i)=>{const a=i*2.39996+t*(0.38+0.8/(1+i%8)),r=2.18+(i%13)/13*1.72;hot.position.set(Math.cos(a)*r,Math.sin(a)*r,0.018);hot.scale.setScalar((0.001+finalRing)*0.65*(0.65+0.55*(0.5+0.5*Math.sin(t*1.8+i))));});
        gridLines.forEach((line) => {
          const attr = line.geometry.attributes.position as THREE.BufferAttribute;
          for (let j = 0; j < attr.count; j++) {
            const x = attr.getX(j), z = attr.getZ(j), r = Math.hypot(x, z);
            const retarded = t - r / 0.42;
            const causal = THREE.MathUtils.smoothstep(retarded, 0, 0.16);
            const sourceWindow = 1 - THREE.MathUtils.smoothstep(retarded, 38, 42);
            const theta = Math.atan2(z, x);
            const retardedPhase = retarded * (0.5 + inspiral * 2.8);
            const quadrupole = Math.cos(2 * (theta - retardedPhase));
            const carrier = Math.sin(2 * retardedPhase);
            const decay = 1 / Math.sqrt(1 + r * 0.12);
            const strain = 0.12 * causal * sourceWindow * quadrupole * carrier * decay * settings.current.intensity;
            attr.setY(j, strain);
          }
          attr.needsUpdate = true;
        });
      });
      camera.position.set(0, 6.8, 10.8);
    } else if (variant === "gravitational-waves") {
      const source = new THREE.Group(); scene.add(source);
      const bodyA = blackHole(0.58);
      const bodyB = blackHole(0.46);
      source.add(bodyA, bodyB);
      const accA = accretionDisk(0.7, 1.08); accA.rotation.x = Math.PI / 2;
      const accB = accretionDisk(0.58, 0.9); accB.rotation.x = Math.PI / 2;
      source.add(accA, accB);
      const grid = new THREE.Group(); scene.add(grid);
      const gridRows: THREE.Line[] = [];
      const steps = 64, extent = 7.2;
      for (let axis = 0; axis < 2; axis++) for (let i = 0; i <= steps; i++) {
        const fixed = -extent + (2 * extent * i / steps);
        const pts = Array.from({ length: steps + 1 }, (_, j) => {
          const v = -extent + (2 * extent * j / steps);
          return axis === 0 ? new THREE.Vector3(v, 0, fixed) : new THREE.Vector3(fixed, 0, v);
        });
        const line = makeLine(pts, 0x35bfff, 0.42);
        grid.add(line); gridRows.push(line);
      }
      const particleA = sphere(0.08, 0xd9f7ff, 0.05, 0, 0x8bdcff);
      const particleB = sphere(0.08, 0xd9f7ff, 0.05, 0, 0x8bdcff);
      animated.push((t) => {
        const p = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
        const chirp = 1 + p * 3.4;
        const angle = t * (0.45 + p * 2.2) * settings.current.intensity;
        const separation = 1.9 - p * 1.05;
        bodyA.position.set(Math.cos(angle) * separation * 0.5, 0, Math.sin(angle) * separation * 0.5);
        bodyB.position.set(-Math.cos(angle) * separation * 0.5, 0, -Math.sin(angle) * separation * 0.5);
        accA.position.copy(bodyA.position); accB.position.copy(bodyB.position);
        accA.rotation.z = angle; accB.rotation.z = angle + Math.PI;
        (accA.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
        (accB.material as THREE.ShaderMaterial).uniforms.uTime.value = t * 1.2;
        const massAsymmetry = settings.current.eccentricity;
        bodyB.scale.setScalar(0.8 + massAsymmetry * 0.55);
        const waveAmp = 0.92 * settings.current.intensity * (1 + massAsymmetry * 0.7);
        gridRows.forEach((line) => {
          const attr = line.geometry.attributes.position as THREE.BufferAttribute;
          for (let j = 0; j < attr.count; j++) {
            const x = attr.getX(j), z = attr.getZ(j), r = Math.sqrt(x * x + z * z);
            const theta = Math.atan2(z, x);
            const waveSpeed = 0.42;
            const retardedTime = t - r / waveSpeed;
            const causalFront = THREE.MathUtils.smoothstep(retardedTime, 0, 0.14);
            const sourceWindow = 1 - THREE.MathUtils.smoothstep(retardedTime, 38, 42);
            const retardedOrbitalPhase = retardedTime * (0.45 + p * 2.2) * settings.current.intensity;
            const quadrupole = Math.cos(2 * (theta - retardedOrbitalPhase));
            const carrier = Math.sin(2 * retardedOrbitalPhase);
            const envelope = Math.exp(-Math.max(0, r - 1.1) * 0.045) / Math.sqrt(1 + r * 0.12);
            const strain = waveAmp * causalFront * sourceWindow * quadrupole * carrier * envelope;
            attr.setY(j, strain);
          }
          attr.needsUpdate = true;
        });
        particleA.position.set(Math.cos(angle) * separation * 0.5, 0.05, Math.sin(angle) * separation * 0.5);
        particleB.position.set(-particleA.position.x, -0.05, -particleA.position.z);
      });
      camera.position.set(0, 7.2, 9.8);
    } else if (variant === "supernova") {
      const core = sphere(0.62, 0xffd2a0, 0.08, 0.1, 0xff5b23);
      const coreGlow = point(0xff6c32, 110, 20); coreGlow.position.set(0, 0.4, 0);
      const shellMaterials = [
        new THREE.MeshPhysicalMaterial({ color: 0xffa45f, emissive: 0xc83c1b, emissiveIntensity: 1.4, transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false, roughness: 0.24, blending: THREE.AdditiveBlending }),
        new THREE.MeshPhysicalMaterial({ color: 0x70baff, emissive: 0x174bba, emissiveIntensity: 1.1, transparent: true, opacity: 0.12, side: THREE.BackSide, depthWrite: false, roughness: 0.3, blending: THREE.AdditiveBlending }),
        new THREE.MeshPhysicalMaterial({ color: 0xffd39a, emissive: 0xff7838, emissiveIntensity: 1.8, transparent: true, opacity: 0.09, side: THREE.BackSide, depthWrite: false, roughness: 0.2, blending: THREE.AdditiveBlending })
      ];
      const shells = shellMaterials.map((material, i) => {
        const shell = new THREE.Mesh(new THREE.SphereGeometry(1, isLowMemory ? 48 : 96, isLowMemory ? 32 : 64), material);
        scene.add(shell); return shell;
      });
      const ejectaCount = isLowMemory ? 700 : 2200;
      const positions = new Float32Array(ejectaCount * 3), directions = new Float32Array(ejectaCount * 3), speeds = new Float32Array(ejectaCount);
      for (let i = 0; i < ejectaCount; i++) {
        const y = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, q = Math.sqrt(1 - y * y);
        directions[i * 3] = Math.cos(a) * q;
        directions[i * 3 + 1] = y;
        directions[i * 3 + 2] = Math.sin(a) * q;
        speeds[i] = 0.75 + Math.random() * 0.75;
      }
      const ejectaGeo = new THREE.BufferGeometry();
      ejectaGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const ejecta = new THREE.Points(ejectaGeo, new THREE.PointsMaterial({ color: 0xffc18a, size: isLowMemory ? 0.045 : 0.06, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
      scene.add(ejecta);
      const shockWaves = Array.from({ length: 3 }, (_, i) => {
        const shock = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshBasicMaterial({ color: i === 1 ? 0x8bcaff : 0xffb46f, wireframe: true, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(shock); return shock;
      });
      const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: 0xffa05a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      flare.scale.set(7, 7, 1); scene.add(flare);
      animated.push((t) => {
        const p = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
        const collapse = THREE.MathUtils.smoothstep(p, 0.02, 0.22);
        const expansion = THREE.MathUtils.smoothstep(p, 0.12, 0.78) * settings.current.intensity;
        core.scale.setScalar(Math.max(0.08, 1 - collapse * 0.88));
        core.rotation.y = t * 0.22;
        coreGlow.intensity = 65 + collapse * 65;
        flare.material.opacity = 0.18 + Math.pow(1 - Math.abs(p - 0.34) * 2.4, 2) * 0.85;
        flare.scale.setScalar(4.0 + collapse * 2.2);
        shells.forEach((shell, i) => {
          const radius = 0.5 + expansion * (1.65 + i * 0.48);
          shell.scale.set(radius * (1 + settings.current.eccentricity * 0.12), radius * 0.88, radius);
          shell.rotation.set(t * (0.05 + i * 0.02), t * (0.08 + i * 0.03), t * 0.04);
          (shell.material as THREE.MeshPhysicalMaterial).opacity = (0.12 - i * 0.025) * (0.3 + expansion * 0.5);
        });
        for (let i = 0; i < ejectaCount; i++) {
          const r = expansion * speeds[i] * 1.6;
          const azimuth = Math.atan2(directions[i * 3 + 2], directions[i * 3]);
          const anisotropy = 1 + settings.current.eccentricity * 0.55 * Math.cos(3 * azimuth + directions[i * 3 + 1] * 4);
          positions[i * 3] = directions[i * 3] * r * anisotropy;
          positions[i * 3 + 1] = directions[i * 3 + 1] * r * (1 + settings.current.eccentricity * 0.24);
          positions[i * 3 + 2] = directions[i * 3 + 2] * r * anisotropy;
        }
        ejectaGeo.attributes.position.needsUpdate = true;
        shockWaves.forEach((shock, i) => {
          const q = (p * 0.8 + i / shockWaves.length * 0.33) % 1;
          shock.scale.setScalar(0.55 + q * expansion * 2.7);
          (shock.material as THREE.MeshBasicMaterial).opacity = (1 - q) * 0.2;
        });
      });
      camera.position.set(0, 8, 19);
    } else if (variant === "relativistic-jets") {
      const hole = blackHole(0.9); scene.add(hole);
      const disk=accretionDisk(1.12,3.55); disk.rotation.x=Math.PI/2.12; disk.visible=!overviewRaymarch;
      const diskOuter=new THREE.Mesh(new THREE.RingGeometry(2.5,3.65,320,32),new THREE.MeshBasicMaterial({color:0x4d3020,transparent:true,opacity:0.035,side:THREE.DoubleSide,depthWrite:false})); diskOuter.rotation.x=Math.PI/2.12; diskOuter.visible=!overviewRaymarch; scene.add(diskOuter);
       const diskClumps:THREE.Mesh[]=[];for(let i=0;i<(isLowMemory?24:64);i++){const a=i*2.39996,r=2.85+(i%17)/17*2.2,clump=new THREE.Mesh(new THREE.SphereGeometry(0.035+(i%4)*0.012,10,8),new THREE.MeshBasicMaterial({color:i%3===0?0xffedc4:i%3===1?0xff9d58:0x76bfff,transparent:true,opacity:0.78,blending:THREE.AdditiveBlending,depthWrite:false}));clump.position.set(Math.cos(a)*r,0,Math.sin(a)*r);if(overviewRaymarch)scene.add(clump);else disk.add(clump);diskClumps.push(clump);}
      const jetGroup=new THREE.Group(); scene.add(jetGroup); const streams:THREE.Mesh[]=[]; const streamMaterials:THREE.MeshBasicMaterial[]=[]; const particlePaths:THREE.CatmullRomCurve3[]=[];
      const makeJetGeometry=(direction:1|-1,width:number,phase:number)=>{const vertices:number[]=[],indices:number[]=[];const rings=isLowMemory?72:144,sides=isLowMemory?18:32,length=5.6;for(let j=0;j<=rings;j++){const u=j/rings,y=direction*(1.22+u*length),radius=width*(0.07+0.93*Math.pow(1-u,0.82))*(1+0.105*Math.sin(u*61+phase)+0.045*Math.sin(u*117-phase*1.7)),bend=(Math.sin(u*8+phase)*0.055+Math.sin(u*19-phase)*0.018)*u;for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2,filament=1+0.035*Math.sin(a*5+u*46+phase);vertices.push(Math.cos(a)*radius*filament+bend,y,Math.sin(a)*radius*filament);}}for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){const a=j*(sides+1)+k,b=a+sides+1;indices.push(a,b,a+1,b,b+1,a+1);}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;};
      for(const direction of [1,-1] as const){for(let layer=0;layer<4;layer++){const width=0.145-layer*0.024,mat=new THREE.MeshBasicMaterial({color:layer===0?0x304c68:layer===1?0x547f9f:layer===2?0x83cfff:0xe6f4ff,transparent:true,opacity:0.055+layer*0.025,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}),stream=new THREE.Mesh(makeJetGeometry(direction,width,layer*1.37+direction),mat);jetGroup.add(stream);streams.push(stream);streamMaterials.push(mat);}particlePaths.push(new THREE.CatmullRomCurve3([new THREE.Vector3(0,direction*1.25,0),new THREE.Vector3(0.025,direction*2.55,0.015),new THREE.Vector3(-0.045,direction*4.25,0.04),new THREE.Vector3(0.07,direction*6.55,0.06)]));}
      const flowCount=isLowMemory?190:620,flowPositions=new Float32Array(flowCount*3),flowGeo=new THREE.BufferGeometry();flowGeo.setAttribute("position",new THREE.BufferAttribute(flowPositions,3));const flow=new THREE.Points(flowGeo,new THREE.PointsMaterial({color:0xd8d2c8,size:isLowMemory?0.035:0.042,transparent:true,opacity:0.72,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(flow);
      const diskHotspot=point(0xffa66b,42,14);diskHotspot.position.set(0,1.2,0);const jetLight=point(0xd8c6ad,18,14);jetLight.position.set(0,2.8,0);
      animated.push((t)=>{const power=settings.current.intensity,divergence=settings.current.eccentricity;(disk.material as THREE.ShaderMaterial).uniforms.uTime.value=t*(0.7+power);disk.rotation.y=t*0.075;diskOuter.rotation.y=-t*0.045;hole.rotation.y=t*0.018;diskClumps.forEach((c,i)=>{const a=i*2.39996+t*(0.42+1.15/(1+i%7));const r=2.85+(i%17)/17*2.2;c.position.set(Math.cos(a)*r,Math.sin(a*2.2)*0.035,Math.sin(a)*r);c.scale.setScalar(0.7+0.5*(0.5+0.5*Math.sin(t*2+i)));});jetGroup.rotation.y=Math.sin(t*0.13)*0.025;streams.forEach((stream,i)=>{const scale=(0.72+power*0.08)*(0.78+divergence*0.24);stream.scale.set(scale,0.9+power*0.16,scale);stream.rotation.z=Math.sin(t*0.22+i*1.7)*0.004;streamMaterials[i].opacity=(0.03+(i%4)*0.02)*power;});for(let i=0;i<flowCount;i++){const side=i%2,q=(t*(0.19+power*0.11)+(i*0.61803398875)%1)%1,path=particlePaths[side];if(path){const v=path.getPoint(q),spread=0.035+q*(0.09+divergence*0.1);flowPositions[i*3]=v.x+Math.sin(i*7.1+t*2)*spread;flowPositions[i*3+1]=v.y;flowPositions[i*3+2]=v.z+Math.cos(i*4.7+t*1.7)*spread;}}flowGeo.attributes.position.needsUpdate=true;diskHotspot.intensity=30+power*12;jetLight.intensity=12+power*8;});
      camera.position.set(0,7.2,14.8);
    } else if (variant === "gravitational-lensing") {
      const lens=blackHole(0.76);scene.add(lens);const lensDisk=accretionDisk(0.96,2.05);lensDisk.rotation.x=Math.PI/2.12;lensDisk.visible=!overviewRaymarch;
       const einstein=ring(1.24,0.055,0xffd49b,0.92);einstein.rotation.x=Math.PI/2.15;const outerEinstein=ring(1.43,0.018,0x70cfff,0.45);outerEinstein.rotation.x=Math.PI/2.15;
      const source=new THREE.Group();source.position.set(4.5,0.35,-1.4);source.rotation.y=-0.25;scene.add(source);
       const sourceHalo=ring(0.62,0.012,0xffc58e,0.42);sourceHalo.position.copy(source.position);sourceHalo.rotation.x=0.3;
       const lensedImages:THREE.Mesh[]=[];for(let i=0;i<4;i++){const image=new THREE.Mesh(new THREE.SphereGeometry(0.09,16,12),new THREE.MeshBasicMaterial({color:i%2?0xffe0b4:0x9bdcff,transparent:true,opacity:0.8,blending:THREE.AdditiveBlending}));scene.add(image);lensedImages.push(image);}const sourceCount=isLowMemory?360:1250,sourcePos=new Float32Array(sourceCount*3);for(let i=0;i<sourceCount;i++){const r=Math.pow(Math.random(),0.65),a=i*2.39996+r*2.5;sourcePos[i*3]=Math.cos(a)*r;sourcePos[i*3+1]=(Math.random()-0.5)*0.11;sourcePos[i*3+2]=Math.sin(a)*r;}const sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(sourcePos,3));source.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffc58e,size:isLowMemory?0.05:0.04,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false})));
      const paths:THREE.CatmullRomCurve3[]=[],photons:THREE.Mesh[]=[],rayLines:THREE.Line[]=[];for(let i=0;i<7;i++){const y=-2.4+i*0.8,path=new THREE.CatmullRomCurve3([new THREE.Vector3(-6,y,0),new THREE.Vector3(-3.1,y,0),new THREE.Vector3(-1.55,y*0.58,0.08),new THREE.Vector3(0,Math.sign(y||1)*0.9,0.12),new THREE.Vector3(1.55,y*0.58,0.08),new THREE.Vector3(3.1,y,0),new THREE.Vector3(6,y,0)]);paths.push(path);const line=makeLine(path.getPoints(140),0x69cfff,0.38);scene.add(line);rayLines.push(line);photons.push(sphere(0.045,0xe7f8ff,0.05,0,0x69cfff));}
      const lensedA=sphere(0.19,0xffd8a6,0.1,0,0xffa85b),lensedB=sphere(0.16,0xffc68d,0.1,0,0xff8d48);
      animated.push((t)=>{const mass=THREE.MathUtils.clamp(settings.current.intensity,0.4,2.5),bendScale=0.65+mass*0.48;(lensDisk.material as THREE.ShaderMaterial).uniforms.uTime.value=t;/* The lens disk remains in the equatorial plane; only its flow pattern changes. */einstein.scale.setScalar(0.88+mass*0.12+Math.sin(t*1.2)*0.018);einstein.rotation.z=t*0.08;outerEinstein.rotation.z=-t*0.045;source.rotation.z=Math.sin(t*0.16)*0.035;sourceHalo.rotation.z=t*0.12;lensedImages.forEach((image,i)=>{const a=t*0.22+i*Math.PI/2,r=1.22+0.08*Math.sin(t*0.8+i);image.position.set(-1.22+Math.cos(a)*r,Math.sin(a)*r,0.2+Math.sin(a*2)*0.08);image.scale.setScalar(0.7+0.3*(0.5+0.5*Math.sin(t*1.7+i)));});paths.forEach((path,i)=>{const y=-2.4+i*0.8,bend=(0.45+Math.abs(y/2.4)*0.95)*bendScale;path.points[2]!.y=y*(0.58-0.08*mass);path.points[3]!.y=Math.sign(y||1)*bend;path.points[4]!.y=y*(0.58-0.08*mass);path.updateArcLengths();rayLines[i]!.geometry.dispose();rayLines[i]!.geometry=new THREE.BufferGeometry().setFromPoints(path.getPoints(140));photons[i]!.position.copy(path.getPoint((t*0.12+i/7)%1));});lensedA.position.set(-1.22,0.92+Math.sin(t*0.7)*0.035,0.15);lensedB.position.set(-1.22,-0.92+Math.sin(t*0.7+1)*0.035,0.15);});
      camera.position.set(0,4.7,15.2);
    } else if (variant === "galaxy-collision") {
      // Restricted N-body encounter: every star responds to both moving galactic gravitational wells.
      const count=isLowMemory?2600:6200,G=1.2,coreMass=6.2,soft=.5;
      type Galaxy={points:THREE.Points;pos:Float32Array;vel:Float32Array;start:Float32Array;startV:Float32Array};
      const makeGalaxy=(seed:number,color:number,side:-1|1):Galaxy=>{let seedState=seed>>>0;const rnd=()=>{seedState=(seedState*1664525+1013904223)>>>0;return seedState/4294967296;};const pos=new Float32Array(count*3),vel=new Float32Array(count*3);for(let i=0;i<count;i++){const r=.16+Math.pow(rnd(),.78)*3.15,arm=Math.floor(rnd()*4),a=arm*Math.PI/2+r*1.9+(rnd()-.5)*.3,k=i*3,v=Math.sqrt(G*coreMass/Math.max(.7,r));pos[k]=side*4.6+Math.cos(a)*r;pos[k+1]=(rnd()-.5)*(.08+r*.07);pos[k+2]=Math.sin(a)*r;vel[k]=-Math.sin(a)*v;vel[k+1]=(rnd()-.5)*.03;vel[k+2]=Math.cos(a)*v;}const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));const points=new THREE.Points(geo,new THREE.PointsMaterial({color,size:isLowMemory?.1:.09,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(points);return{points,pos,vel,start:pos.slice(),startV:vel.slice()};};
      const A=makeGalaxy(1307,0xb8d9ff,-1),B=makeGalaxy(2903,0xffc58e,1),coreA=sphere(.5,0xdcecff,.12,.05,0x75aaff),coreB=sphere(.45,0xffd2a6,.12,.05,0xff9955);
      const centers=(p:number)=>{const pass=THREE.MathUtils.smoothstep(p,.12,.64),merge=THREE.MathUtils.smoothstep(p,.76,.99),x=(4.6-9.2*pass)*(1-merge),z=Math.sin(pass*Math.PI)*1.9*(1-merge);return[new THREE.Vector3(-x,0,-z),new THREE.Vector3(x,0,z)] as const;};
      const reset=(q:Galaxy)=>{q.pos.set(q.start);q.vel.set(q.startV);(q.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate=true;};
      const force=(x:number,y:number,z:number,a:THREE.Vector3,b:THREE.Vector3,o:THREE.Vector3)=>{const ax=a.x-x,ay=a.y-y,az=a.z-z,bx=b.x-x,by=b.y-y,bz=b.z-z,ra=Math.pow(ax*ax+ay*ay+az*az+soft,1.5),rb=Math.pow(bx*bx+by*by+bz*bz+soft,1.5);return o.set(G*coreMass*(ax/ra+bx/rb),G*coreMass*(ay/ra+by/rb),G*coreMass*(az/ra+bz/rb));};
      const tmp=new THREE.Vector3();let lastP=0;
      const integrate=(q:Galaxy,a:THREE.Vector3,b:THREE.Vector3,dt:number)=>{for(let i=0;i<count;i++){const k=i*3,f0=force(q.pos[k]!,q.pos[k+1]!,q.pos[k+2]!,a,b,tmp);q.vel[k]+=f0.x*dt*.5;q.vel[k+1]+=f0.y*dt*.5;q.vel[k+2]+=f0.z*dt*.5;q.pos[k]+=q.vel[k]!*dt;q.pos[k+1]+=q.vel[k+1]!*dt;q.pos[k+2]+=q.vel[k+2]!*dt;const f1=force(q.pos[k]!,q.pos[k+1]!,q.pos[k+2]!,a,b,tmp);q.vel[k]+=f1.x*dt*.5;q.vel[k+1]+=f1.y*dt*.5;q.vel[k+2]+=f1.z*dt*.5;}(q.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate=true;};
      animated.push((t)=>{const p=THREE.MathUtils.clamp(settings.current.progress,0,1);if(p+0.002<lastP){reset(A);reset(B);lastP=0;}const delta=Math.min(Math.max(0,p-lastP),0.02);const previousP=lastP;lastP+=delta;const total=delta*20,steps=Math.max(1,Math.ceil(total/.025)),dt=total/steps;for(let j=0;j<steps&&total>0;j++){const [a,b]=centers(previousP+(j+1)/steps*delta);integrate(A,a,b,dt);integrate(B,a,b,dt);}const [a,b]=centers(lastP);coreA.position.copy(a);coreB.position.copy(b);const rem=1-THREE.MathUtils.smoothstep(p,.78,.99);coreA.scale.setScalar(Math.max(.02,rem));coreB.scale.setScalar(Math.max(.02,rem));A.points.rotation.y=-.08+p*.16;B.points.rotation.y=.12-p*.19;A.points.rotation.x=.08+p*.16;B.points.rotation.x=-.07-p*.13;});
      camera.position.set(0,6.7,11.8);
    } else if (variant === "magnetic-field") {
      const star=sphere(0.72,0xd9efff,0.12,0.08,0x287dff),magneticAxis=new THREE.Group();scene.add(magneticAxis);const fieldLines:THREE.Mesh[]=[];
      for(let i=0;i<(isLowMemory?20:32);i++){const a=i*Math.PI*2/(isLowMemory?22:36),pts=Array.from({length:120},(_,j)=>{const q=(j/119-0.5)*Math.PI*1.84,r=0.86+2.8*Math.pow(Math.cos(q),2);return new THREE.Vector3(Math.cos(a)*r*Math.cos(q),r*Math.sin(q),Math.sin(a)*r*Math.cos(q));}),curve=new THREE.CatmullRomCurve3(pts),tube=new THREE.Mesh(new THREE.TubeGeometry(curve,140,isLowMemory?0.018:0.024,6,false),new THREE.MeshBasicMaterial({color:i%3===0?0xb28bff:0x63d8ff,transparent:true,opacity:0.88,blending:THREE.AdditiveBlending,depthWrite:false}));magneticAxis.add(tube);fieldLines.push(tube);}
      const particleCount=isLowMemory?42:128,particles:THREE.Mesh[]=[];for(let i=0;i<particleCount;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.035,12,8),new THREE.MeshBasicMaterial({color:i%2?0xffd18b:0x8beaff,transparent:true,opacity:0.9}));scene.add(p);particles.push(p);}
      const flareArcs:THREE.Mesh[]=[];for(let i=0;i<4;i++){const curve=new THREE.CatmullRomCurve3(Array.from({length:40},(_,j)=>{const q=j/39*Math.PI;return new THREE.Vector3(Math.cos(q)*1.05,Math.sin(q)*(1.5+i*0.22),Math.sin(q)*0.22);})),arc=new THREE.Mesh(new THREE.TubeGeometry(curve,80,0.018,6,false),new THREE.MeshBasicMaterial({color:0x7edfff,transparent:true,opacity:0.22,blending:THREE.AdditiveBlending}));magneticAxis.add(arc);flareArcs.push(arc);}
      animated.push((t)=>{const tilt=(settings.current.eccentricity-0.5)*1.5;magneticAxis.rotation.set(tilt,t*0.12,Math.sin(t*0.2)*0.12);star.rotation.y=t*0.16;fieldLines.forEach((line,i)=>{(line.material as THREE.MeshBasicMaterial).opacity=0.72+0.18*(0.5+0.5*Math.sin(t*1.5+i*0.55));});particles.forEach((p,i)=>{const phase=(t*(0.12+(i%11)*0.021)+(i*0.61803398875)%1)%1,theta=(i%36)*Math.PI*2/36+phase*Math.PI*(2.1+(i%3)*0.55)+Math.sin(t*0.8+i)*0.12,q=(phase-0.5)*Math.PI*(1.35+(i%4)*0.09),r=0.95+2.35*Math.pow(Math.cos(q),2),local=new THREE.Vector3(Math.cos(theta)*r*Math.cos(q),r*Math.sin(q),Math.sin(theta)*r*Math.cos(q));p.position.copy(magneticAxis.localToWorld(local));p.scale.setScalar(0.7+0.45*Math.sin(t*5+i));});flareArcs.forEach((arc,i)=>{(arc.material as THREE.MeshBasicMaterial).opacity=0.12+0.26*Math.max(0,Math.sin(t*0.8+i*1.7));});});
      camera.position.set(0,6.8,13.4);
    } else if (variant === "spectroscopy") {
      const star=sphere(1.42,0xffd18a,0.14,0.05,0xff8a35),starGlow=point(0xffa65b,82,17);star.position.set(-4.3,0,0);starGlow.position.set(-4.3,1.7,0);
      const slit=new THREE.Mesh(new THREE.BoxGeometry(0.16,1.65,0.16),new THREE.MeshPhysicalMaterial({color:0xa8c8e4,metalness:0.8,roughness:0.24}));slit.position.set(-1.85,0,0);scene.add(slit);
      const prism=new THREE.Mesh(new THREE.OctahedronGeometry(0.78,1),new THREE.MeshPhysicalMaterial({color:0x9bdcff,metalness:0.05,roughness:0.08,transmission:0.78,thickness:0.8,transparent:true,opacity:0.72,iridescence:0.8,iridescenceIOR:1.3}));scene.add(prism);
      const spectrumCanvas=document.createElement("canvas");spectrumCanvas.width=1024;spectrumCanvas.height=128;const ctx=spectrumCanvas.getContext("2d");const lineBases=[118,270,430,612,790,914];const drawSpectrum=(velocity:number,temperature:number)=>{if(!ctx)return;ctx.clearRect(0,0,1024,128);const grad=ctx.createLinearGradient(0,0,1024,0);const heat=THREE.MathUtils.clamp((temperature-0.5)/2,0,1);const blue=heat>0.5;[[0,blue?"#252f9e":"#4526a5"],[0.14,"#285cff"],[0.3,"#35d9e8"],[0.46,"#42d56a"],[0.62,"#f4e64d"],[0.78,"#ff963c"],[1,blue?"#9b315f":"#c92c42"]].forEach(([p,c])=>grad.addColorStop(p as number,c as string));ctx.fillStyle=grad;ctx.fillRect(0,0,1024,128);const shift=velocity*86;lineBases.forEach((x,i)=>{const px=x+shift;ctx.fillStyle="rgba(2,5,14,"+(i%2?0.72:0.94)+")";ctx.fillRect(px,0,i%2?5:9,128);ctx.fillStyle="rgba(255,255,255,0.18)";ctx.fillRect(px+9,0,1,128);});};drawSpectrum(0,1.25);
      const absorptionMarkers:THREE.Mesh[]=[];for(const x of [-2.7,-1.58,-0.72,0.72,1.65,2.55]){const marker=new THREE.Mesh(new THREE.BoxGeometry(0.036,1.26,0.03),new THREE.MeshBasicMaterial({color:0x080d18,transparent:true,opacity:0.98}));marker.position.set(3.2+x,-0.1,0.055);scene.add(marker);absorptionMarkers.push(marker);}
       const spectrumTex=new THREE.CanvasTexture(spectrumCanvas);spectrumTex.colorSpace=THREE.SRGBColorSpace;const spectrum=new THREE.Mesh(new THREE.PlaneGeometry(6.2,1.45),new THREE.MeshBasicMaterial({map:spectrumTex,side:THREE.DoubleSide}));spectrum.position.set(3.2,-0.1,0);scene.add(spectrum);
      const frame=new THREE.Mesh(new THREE.BoxGeometry(6.38,1.58,0.07),new THREE.MeshStandardMaterial({color:0x344b65,metalness:0.8,roughness:0.3,wireframe:true}));frame.position.copy(spectrum.position);scene.add(frame);
       const collimator=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,2.25,48,1,true),new THREE.MeshPhysicalMaterial({color:0x506b86,metalness:0.82,roughness:0.24,side:THREE.DoubleSide}));collimator.rotation.z=Math.PI/2;collimator.position.x=-3.0;scene.add(collimator);
       const lensA=new THREE.Mesh(new THREE.SphereGeometry(0.42,32,20),new THREE.MeshPhysicalMaterial({color:0x9bdcff,transmission:0.72,roughness:0.08,thickness:0.5,transparent:true,opacity:0.65}));lensA.scale.set(0.22,1.4,1.4);lensA.position.x=-1.15;scene.add(lensA);
       const detector=new THREE.Mesh(new THREE.BoxGeometry(0.16,1.8,0.34),new THREE.MeshStandardMaterial({color:0x7894ad,metalness:0.7,roughness:0.3}));detector.position.set(6.55,-0.1,0);scene.add(detector);
       const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.2,6.45,24,1,true),new THREE.MeshBasicMaterial({color:0xffe5b7,transparent:true,opacity:0.11,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));beam.rotation.z=Math.PI/2;beam.position.set(-1.0,0,0);scene.add(beam);
      const rays:THREE.Line[]=[];for(let i=0;i<5;i++){const y=(i-2)*0.12,l=makeLine([new THREE.Vector3(-3.8,y,0),new THREE.Vector3(-1.78,y,0),new THREE.Vector3(-0.45,y*0.45,0),new THREE.Vector3(0.55,y*0.8,0),new THREE.Vector3(2,y*1.1,0)],0xffe3b1,0.16);scene.add(l);rays.push(l);}
      const photonCount=isLowMemory?18:48,photons:THREE.Mesh[]=[];for(let i=0;i<photonCount;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.035,10,8),new THREE.MeshBasicMaterial({color:0xfff1d4,blending:THREE.AdditiveBlending}));scene.add(p);photons.push(p);}
      animated.push((t)=>{const velocity=THREE.MathUtils.clamp(settings.current.eccentricity,0,0.8)-0.4,temperature=settings.current.intensity;star.rotation.y=t*0.1;starGlow.intensity=38+temperature*20;starGlow.color.setHSL(0.09+temperature*0.012,0.82,0.56);(star.material as THREE.MeshPhysicalMaterial).emissive.setHSL(0.075+temperature*0.012,0.86,0.25);collimator.rotation.x=Math.sin(t*0.25)*0.015;lensA.rotation.y=Math.sin(t*0.35)*0.04;beam.material.opacity=0.08+0.05*(0.5+0.5*Math.sin(t*2.1));drawSpectrum(velocity,temperature);spectrumTex.needsUpdate=true;const shift=velocity*86;absorptionMarkers.forEach((marker,i)=>{marker.position.x=3.2+(lineBases[i]!+shift-512)/1024*6.2;});spectrum.position.y=-0.1+Math.sin(t*0.35)*0.035;(spectrum.material as THREE.MeshBasicMaterial).opacity=0.96;rays.forEach((ray,i)=>{(ray.material as THREE.LineBasicMaterial).opacity=0.1+0.12*(0.5+0.5*Math.sin(t*1.8+i));});photons.forEach((p,i)=>{const q=(t*0.22+i/photonCount)%1;p.position.set(-3.8+q*5.8,Math.sin(q*Math.PI*2+i)*0.08,0.12+Math.sin(t+i)*0.025);});});
      target.set(0.5,0,0);camera.position.set(0.5,3.6,11.5);
    } else if (variant === "stellar-fusion") {
      const star=sphere(1.7,0xff9a52,0.2,0.04,0xff5718);star.visible=false;
      const core=new THREE.Mesh(new THREE.SphereGeometry(1.28,isLowMemory?48:96,isLowMemory?32:64),new THREE.MeshBasicMaterial({color:0xffe5a1,transparent:true,opacity:0.075,wireframe:true,blending:THREE.AdditiveBlending}));scene.add(core);
      const glow=new THREE.Mesh(new THREE.SphereGeometry(1.18,64,48),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0}},vertexShader:"varying vec3 n; varying vec3 v; varying vec3 p; void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);p=position;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform float uTime; varying vec3 n; varying vec3 v; varying vec3 p; void main(){float rim=pow(1.0-max(dot(normalize(n),normalize(v)),0.0),1.6);float turbulence=0.65+0.35*sin(p.x*18.0+p.y*23.0-uTime*2.8);gl_FragColor=vec4(1.0,0.35+0.3*turbulence,0.08,rim*0.38*turbulence);}"}));scene.add(glow);
      const plasmaCount=isLowMemory?100:260,plasmaPos=new Float32Array(plasmaCount*3),plasmaVel=new Float32Array(plasmaCount*3);
      for(let i=0;i<plasmaCount;i++){const r=Math.cbrt(Math.random())*1.12,a=Math.random()*Math.PI*2,z=Math.random()*2-1,q=Math.sqrt(1-z*z),k=i*3;plasmaPos[k]=r*q*Math.cos(a);plasmaPos[k+1]=r*q*Math.sin(a);plasmaPos[k+2]=r*z;plasmaVel[k]=(Math.random()-0.5)*0.55;plasmaVel[k+1]=(Math.random()-0.5)*0.55;plasmaVel[k+2]=(Math.random()-0.5)*0.55;}
      const plasmaGeo=new THREE.BufferGeometry();plasmaGeo.setAttribute("position",new THREE.BufferAttribute(plasmaPos,3));
      scene.add(new THREE.Points(plasmaGeo,new THREE.PointsMaterial({color:0xffb36b,size:isLowMemory?0.034:0.038,transparent:true,opacity:0.5,blending:THREE.AdditiveBlending,depthWrite:false})));
      const randomPoint=(radius:number)=>{const z=Math.random()*2-1,a=Math.random()*Math.PI*2,r=radius*Math.cbrt(Math.random()),q=Math.sqrt(1-z*z);return new THREE.Vector3(r*q*Math.cos(a),r*q*Math.sin(a),r*z);};
      const makeNucleus=(count:number)=>{const group=new THREE.Group();for(let i=0;i<count;i++){const proton=i%2===0,mesh=new THREE.Mesh(new THREE.SphereGeometry(0.105,16,12),new THREE.MeshPhysicalMaterial({color:proton?0xff766d:0x8dcfff,emissive:proton?0x75130e:0x123b68,emissiveIntensity:0.36,roughness:0.42,metalness:0.02}));mesh.position.copy(randomPoint(0.13));group.add(mesh);}scene.add(group);group.scale.setScalar(0.001);return group;};
      type ReactionPacket={center:THREE.Vector3;protons:THREE.Mesh[];positions:THREE.Vector3[];velocities:THREE.Vector3[];d1:THREE.Group;d2:THREE.Group;he3a:THREE.Group;he3b:THREE.Group;he4:THREE.Group;phase:number;phaseTime:number;};
      const packets:ReactionPacket[]=[];
      const packetCount=isLowMemory?3:7;
      const spawnPacket=(packet:ReactionPacket)=>{packet.center.copy(randomPoint(0.84));packet.phase=0;packet.phaseTime=0;packet.positions.forEach((p,i)=>{p.copy(packet.center).add(randomPoint(0.44));packet.velocities[i]!.set((Math.random()-0.5)*1.25,(Math.random()-0.5)*1.25,(Math.random()-0.5)*1.25);packet.protons[i]!.position.copy(p);packet.protons[i]!.visible=true;packet.protons[i]!.scale.setScalar(1);});[packet.d1,packet.d2,packet.he3a,packet.he3b,packet.he4].forEach(n=>n.scale.setScalar(0.001));};
      for(let p=0;p<packetCount;p++){const protons:THREE.Mesh[]=[],positions:THREE.Vector3[]=[],velocities:THREE.Vector3[]=[];for(let i=0;i<6;i++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.086,16,12),new THREE.MeshPhysicalMaterial({color:0xff665f,emissive:0x7b1713,emissiveIntensity:0.52,roughness:0.35}));scene.add(mesh);protons.push(mesh);positions.push(new THREE.Vector3());velocities.push(new THREE.Vector3());}const packet:ReactionPacket={center:randomPoint(0.84),protons,positions,velocities,d1:makeNucleus(2),d2:makeNucleus(2),he3a:makeNucleus(3),he3b:makeNucleus(3),he4:makeNucleus(4),phase:0,phaseTime:0};packets.push(packet);spawnPacket(packet);}
      const ejectaCount=isLowMemory?28:64,ejectaDirections:THREE.Vector3[]=[];for(let i=0;i<ejectaCount;i++)ejectaDirections.push(randomPoint(1).normalize());
      const ejectaPositions=new Float32Array(ejectaCount*3),ejectaGeo=new THREE.BufferGeometry();ejectaGeo.setAttribute("position",new THREE.BufferAttribute(ejectaPositions,3));
      const ejecta=new THREE.Points(ejectaGeo,new THREE.PointsMaterial({color:0xffe0a5,size:0.05,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(ejecta);
      const emitted:THREE.Mesh[]=[];for(let i=0;i<packetCount*6;i++){const color=i%6<2?0xff756c:i%2?0x8dffe2:0xff9bd7,particle=new THREE.Mesh(new THREE.SphereGeometry(i%6<2?0.045:0.034,10,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(particle);emitted.push(particle);}
      let lastTime=0;
      animated.push((t)=>{const dt=settings.current.running?Math.min(0.035,Math.max(0,t-lastTime)):0;lastTime=t;const heat=THREE.MathUtils.clamp(settings.current.intensity,0.5,2.5),density=THREE.MathUtils.clamp(settings.current.eccentricity,0.1,1);
        for(let i=0;i<plasmaCount;i++){const k=i*3;plasmaVel[k]+=(Math.random()-0.5)*dt*2.6*heat;plasmaVel[k+1]+=(Math.random()-0.5)*dt*2.6*heat;plasmaVel[k+2]+=(Math.random()-0.5)*dt*2.6*heat;plasmaVel[k]*=0.986;plasmaVel[k+1]*=0.986;plasmaVel[k+2]*=0.986;plasmaPos[k]+=plasmaVel[k]*dt;plasmaPos[k+1]+=plasmaVel[k+1]*dt;plasmaPos[k+2]+=plasmaVel[k+2]*dt;const r=Math.hypot(plasmaPos[k],plasmaPos[k+1],plasmaPos[k+2]);if(r>1.15){const f=1.15/r;plasmaPos[k]*=f;plasmaPos[k+1]*=f;plasmaPos[k+2]*=f;plasmaVel[k]*=-0.75;plasmaVel[k+1]*=-0.75;plasmaVel[k+2]*=-0.75;}}
        plasmaGeo.attributes.position.needsUpdate=true;core.rotation.y=-t*0.08;core.scale.setScalar(0.98+0.025*Math.sin(t*1.8));(glow.material as THREE.ShaderMaterial).uniforms.uTime.value=t;star.rotation.y=t*0.025;
        packets.forEach((packet,pi)=>{packet.phaseTime+=dt;const p=packet.positions,v=packet.velocities;
          if(packet.phase===0){for(let i=0;i<6;i++){const toward=packet.center.clone().sub(p[i]!).multiplyScalar(0.18+0.16*density),partner=i<2?(i===0?1:0):(i<4?(i===2?3:2):-1);v[i]!.addScaledVector(toward,dt*heat);if(partner>=0){const pairPull=p[partner]!.clone().sub(p[i]!).multiplyScalar(1.05+0.55*density);v[i]!.addScaledVector(pairPull,dt*heat*1.55);}v[i]!.add(randomPoint(1).multiplyScalar(dt*0.48*heat));v[i]!.multiplyScalar(0.992);p[i]!.addScaledVector(v[i]!,dt);const offset=p[i]!.distanceTo(packet.center);if(offset>0.6){const n=p[i]!.clone().sub(packet.center).normalize();p[i]!.copy(packet.center).addScaledVector(n,0.6);v[i]!.reflect(n).multiplyScalar(0.72);}packet.protons[i]!.position.copy(p[i]!);}
            const collideA=p[0]!.distanceTo(p[1]!)<0.25,collideB=p[2]!.distanceTo(p[3]!)<0.25;if(collideA&&collideB){packet.phase=1;packet.phaseTime=0;packet.protons.slice(0,4).forEach(m=>{m.visible=false;});packet.d1.position.copy(p[0]!).add(p[1]!).multiplyScalar(0.5);packet.d2.position.copy(p[2]!).add(p[3]!).multiplyScalar(0.5);packet.d1.scale.setScalar(1);packet.d2.scale.setScalar(1);}}
          else if(packet.phase===1){const targets=[packet.d1.position,packet.d2.position];for(let j=0;j<2;j++){const idx=4+j,target=targets[j]!,direction=target.clone().sub(p[idx]!).normalize();v[idx]!.addScaledVector(direction,dt*(1.8+heat*0.35));v[idx]!.add(randomPoint(1).multiplyScalar(dt*0.22));v[idx]!.multiplyScalar(0.985);p[idx]!.addScaledVector(v[idx]!,dt);packet.protons[idx]!.position.copy(p[idx]!);if(p[idx]!.distanceTo(target)<0.26)packet.protons[idx]!.visible=false;}packet.d1.position.lerp(packet.center,Math.min(1,dt*1.35));packet.d2.position.lerp(packet.center,Math.min(1,dt*1.35));if(packet.protons[4]!.visible===false&&packet.protons[5]!.visible===false){packet.phase=2;packet.phaseTime=0;packet.he3a.position.copy(packet.d1.position);packet.he3b.position.copy(packet.d2.position);packet.he3a.scale.setScalar(1);packet.he3b.scale.setScalar(1);packet.d1.scale.setScalar(0.001);packet.d2.scale.setScalar(0.001);}}
          else if(packet.phase===2){packet.he3a.position.lerp(packet.center,dt*1.35);packet.he3b.position.lerp(packet.center,dt*1.35);if(packet.he3a.position.distanceTo(packet.he3b.position)<0.3){packet.phase=3;packet.phaseTime=0;packet.he4.position.copy(packet.he3a.position).add(packet.he3b.position).multiplyScalar(0.5);packet.he4.scale.setScalar(1);packet.he3a.scale.setScalar(0.001);packet.he3b.scale.setScalar(0.001);}}
          else if(packet.phase===3){const burst=Math.exp(-Math.pow((packet.phaseTime-0.12)/0.28,2));const base=pi*6;for(let j=0;j<6;j++){const particle=emitted[base+j]!,dir=ejectaDirections[(pi*7+j*11)%ejectaDirections.length]!;particle.position.copy(packet.he4.position).addScaledVector(dir,packet.phaseTime*(j<2?0.95:j%2?1.8:1.25));(particle.material as THREE.MeshBasicMaterial).opacity=(j<2?0.78:0.9)*burst;}if(packet.phaseTime>1.25){for(let j=0;j<6;j++)(emitted[pi*6+j]!.material as THREE.MeshBasicMaterial).opacity=0;spawnPacket(packet);}}
        });
        for(let i=0;i<ejectaCount;i++){const d=ejectaDirections[i]!,q=(t*0.12+i/ejectaCount)%1,r=0.16+q*2.4;ejectaPositions[i*3]=Math.cos(t+i)*0.025+d.x*r;ejectaPositions[i*3+1]=d.y*r;ejectaPositions[i*3+2]=d.z*r;}ejectaGeo.attributes.position.needsUpdate=true;(ejecta.material as THREE.PointsMaterial).opacity=0.12+0.16*(0.5+0.5*Math.sin(t*2.2));
      });
      camera.position.set(0,0.3,6.9);
    } else if (variant === "spacetime") {
      const grid = new THREE.Group(); scene.add(grid);
      const size = 12, steps = 44, depthLines: THREE.Line[] = [];
      for (let i = 0; i <= steps; i++) {
        const fixed = -size / 2 + size * i / steps;
        const row = Array.from({ length: steps + 1 }, (_, j) => new THREE.Vector3(-size / 2 + size * j / steps, 0, fixed));
        const col = Array.from({ length: steps + 1 }, (_, j) => new THREE.Vector3(fixed, 0, -size / 2 + size * j / steps));
        const a = makeLine(row, 0x9ceaff, 0.94), b = makeLine(col, 0x5bbcff, 0.82);
        grid.add(a, b); depthLines.push(a, b);
      }
      const mass = blackHole(0.78); scene.add(mass);
      const spaceDisk=accretionDisk(1.0,2.5);spaceDisk.rotation.x=Math.PI/2.12;spaceDisk.visible=!overviewRaymarch;
      const photonPath = new THREE.CatmullRomCurve3([new THREE.Vector3(-5.7, 0.1, -2.4), new THREE.Vector3(-3.2, -0.1, -1.3), new THREE.Vector3(-1.2, -0.55, -0.4), new THREE.Vector3(0.8, -0.72, 0.3), new THREE.Vector3(3.1, -0.18, 1.2), new THREE.Vector3(5.7, 0.1, 2.1)]);
      const rayGeometry = new THREE.BufferGeometry();
      rayGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(221 * 3), 3));
      const ray = new THREE.Line(rayGeometry, new THREE.LineBasicMaterial({ color: 0xffc477, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }));
      scene.add(ray);
      const photon = sphere(0.105, 0xfff2c5, 0.06, 0, 0xffb65b);
      const observer = ring(0.35, 0.025, 0x72d9ff, 0.9); observer.position.set(4.2, 0.2, 2.1);
      const massGlow = point(0x4a9dff, 42, 14); massGlow.position.set(0, 1, 0);
      animated.push((t) => {
        const massStrength = THREE.MathUtils.clamp(settings.current.intensity, 0.12, 3.5);
        (spaceDisk.material as THREE.ShaderMaterial).uniforms.uTime.value=t;// Keep the accretion plane fixed; its shader animates the orbital flow.
        const observerRadius = THREE.MathUtils.clamp(settings.current.eccentricity, 1.05, 20);
        const impact = THREE.MathUtils.clamp(settings.current.orbitalMassRatio, 0.1, 1);
        const depthScale = 0.55 + massStrength * 0.92;
        depthLines.forEach((line) => {
          const attr = line.geometry.attributes.position as THREE.BufferAttribute;
          for (let j = 0; j < attr.count; j++) {
            const x = attr.getX(j), z = attr.getZ(j), r2 = x * x + z * z;
            const curvature = depthScale * Math.exp(-r2 / (2.2 + observerRadius * 0.22));
            attr.setY(j, -curvature);
          }
          attr.needsUpdate = true;
        });
        const bend = 0.25 + (1 - impact) * 1.25 + massStrength * 0.16;
        const curvePoints = photonPath.points;
        curvePoints[1]!.y = -bend * 0.35; curvePoints[2]!.y = -bend; curvePoints[3]!.y = -bend * 0.72; curvePoints[4]!.y = -bend * 0.22;
        photonPath.updateArcLengths();
        const rayPoints = photonPath.getPoints(220);
        const rayAttr = ray.geometry.attributes.position as THREE.BufferAttribute;
        rayPoints.forEach((point, i) => rayAttr.setXYZ(i, point.x, point.y, point.z));
        rayAttr.needsUpdate = true;
        photon.position.copy(photonPath.getPoint((t * (0.09 + impact * 0.04)) % 1));
        mass.rotation.y = t * 0.1;
        mass.scale.setScalar(0.82 + massStrength * 0.055);
        observer.position.set(4.2, -Math.max(0.05, 0.4 / Math.sqrt(Math.max(0.02, 1 - 1 / observerRadius))), 2.1);
        observer.rotation.z = t * 0.4;
        massGlow.intensity = 28 + massStrength * 14;
      });
      camera.position.set(0, 8.2, 15.2);
    } else if (variant === "relativity") {
      const ship = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.0, 48), new THREE.MeshPhysicalMaterial({ color: 0xb8d5e9, metalness: 0.82, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12 }));
      body.rotation.x = -Math.PI / 2;
      ship.add(body);
      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x7bdcff, metalness: 0.45, roughness: 0.12, transmission: 0.2, emissive: 0x164d75 }));
      cockpit.position.z = -0.35; ship.add(cockpit);
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x47617b, metalness: 0.8, roughness: 0.28 });
      for (const side of [-1, 1]) { const wing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.6), wingMat); wing.position.set(side * 0.48, 0, 0.2); ship.add(wing); }
      scene.add(ship); ship.rotation.y = Math.PI;
      const engineGlow = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 1.5, 32, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x54cfff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
      );
      engineGlow.rotation.x = Math.PI / 2;
      engineGlow.position.z = 1.15;
      ship.add(engineGlow);
      const engineCore = new THREE.PointLight(0x55cfff, 18, 7, 2);
      engineCore.position.z = 0.8;
      ship.add(engineCore);
      const warpHalo = ring(2.1, 0.025, PALETTE.cyan, 0.32);
      warpHalo.position.z = -2.2;
      warpHalo.rotation.x = Math.PI / 2;
      const streaks: THREE.Line[] = [];
      for (let i = 0; i < 70; i++) {
        const x = (Math.random() - 0.5) * 15, y = (Math.random() - 0.5) * 9;
        const line = makeLine([new THREE.Vector3(x, y, -10), new THREE.Vector3(x, y, -2)], PALETTE.cyan, 0.45);
        scene.add(line); streaks.push(line);
      }
      // Two explicit reference frames: a laboratory clock and a clock carried by the ship.
      const labMarker = sphere(0.24, 0x7bdcff, 0.2, 0.25, 0x176a9d);
      labMarker.position.set(-3.4, -0.55, 0);
      const labClock = ring(0.72, 0.035, PALETTE.cyan, 0.9);
      labClock.position.set(-3.4, -0.55, 0);
      const shipClock = ring(0.72, 0.035, PALETTE.amber, 0.9);
      shipClock.position.set(3.4, -0.55, 0);
      const clockHubA = sphere(0.09, 0xeaf8ff, 0.2, 0, 0x8bdcff);
      const clockHubB = sphere(0.09, 0xffe3bd, 0.2, 0, 0xffa64d);
      clockHubA.position.set(-3.4, -0.55, 0.02);
      clockHubB.position.set(3.4, -0.55, 0.02);
      const handA = makeLine([new THREE.Vector3(0, 0, 0.06), new THREE.Vector3(0, 0.57, 0.06)], 0xeaf8ff, 0.95);
      const handB = makeLine([new THREE.Vector3(0, 0, 0.06), new THREE.Vector3(0, 0.57, 0.06)], 0xffd29a, 0.95);
      handA.position.set(-3.4, -0.55, 0);
      handB.position.set(3.4, -0.55, 0);
      scene.add(handA, handB);
      animated.push((t) => { const v = Math.min(0.995, Math.max(0, settings.current.beta)); ship.position.x = 1.7 + Math.sin(t * 0.3) * 0.12; ship.position.z = -0.2; labClock.rotation.z = -t; shipClock.rotation.z = -t * Math.sqrt(1 - v * v); handA.rotation.z = -t; handB.rotation.z = -t * Math.sqrt(1 - v * v); engineGlow.scale.set(0.8 + v * 0.5, 0.8 + v * 0.5, 0.72 + 0.45 * Math.sin(t * 8)); (engineGlow.material as THREE.MeshBasicMaterial).opacity = 0.24 + v * 0.42; warpHalo.rotation.z = t * (0.2 + v); warpHalo.scale.setScalar(0.82 + 0.1 * Math.sin(t * 2.2)); streaks.forEach((s, i) => { const p = s.geometry.attributes.position as THREE.BufferAttribute; const z = ((t * (1 + v * 7) + i * 0.31) % 10) - 10; p.setZ(0, z - 5); p.setZ(1, z); p.needsUpdate = true; }); });
      camera.position.set(0, 3.4, 13.5);
    } else if (variant === "double-slit") {
      const source = sphere(0.24, 0xfff1bd, 0.12, 0, 0xffb94f);
      source.position.set(-4.6, 0, 0);
      const sourceGlow = ring(0.48, 0.025, PALETTE.amber, 0.8);
      sourceGlow.position.copy(source.position);
      const barrierMat = new THREE.MeshStandardMaterial({ color: 0x8ca9c2, metalness: 0.86, roughness: 0.24 });
      for (const y of [-1.2, 1.2]) { const block = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.65, 1.2), barrierMat); block.position.set(-1, y, 0); scene.add(block); }
      const slitEdges = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 1.2), barrierMat); slitEdges.position.set(-1, 0, 0); scene.add(slitEdges);
      const fringeCanvas = document.createElement("canvas");
      fringeCanvas.width = 256; fringeCanvas.height = 1024;
      const fringeContext = fringeCanvas.getContext("2d");
      if (fringeContext) {
        for (let y = 0; y < fringeCanvas.height; y++) {
          const normalized = (y - fringeCanvas.height / 2) / (fringeCanvas.height / 2);
          const envelope = Math.exp(-normalized * normalized * 5.2);
          const intensity = Math.pow(Math.cos(normalized * 34.0), 2) * envelope;
          const alpha = Math.round(28 + intensity * 220);
          fringeContext.fillStyle = "rgba(82,205,255," + alpha / 255 + ")";
          fringeContext.fillRect(0, y, fringeCanvas.width, 1);
        }
      }
      const fringeTexture = new THREE.CanvasTexture(fringeCanvas);
      fringeTexture.colorSpace = THREE.SRGBColorSpace;
      const fringeScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, 4.8),
        new THREE.MeshBasicMaterial({ map: fringeTexture, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      fringeScreen.rotation.y = Math.PI / 2;
      fringeScreen.position.set(4.12, 0, 0);
      scene.add(fringeScreen);
      const detector = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.8, 0.18), new THREE.MeshBasicMaterial({ color: 0x8adfff, transparent: true, opacity: 0.1 })); detector.position.set(4.2, 0, 0); scene.add(detector);
      const waves: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) { const w = ring(0.6 + i * 0.42, 0.012, PALETTE.cyan, 0.5); w.position.set(-3.2, 0, 0); waves.push(w); }
      const particles: THREE.Mesh[] = [];
      for (let i = 0; i < 32; i++) { const p = sphere(0.035, 0xffe6a6, 0.1, 0, 0xffa83e); particles.push(p); }
      animated.push((t) => { waves.forEach((w, i) => { const r = 0.6 + ((t * 0.65 + i * 0.42) % 2.6); w.scale.setScalar(r / (0.6 + i * 0.42)); }); particles.forEach((p, i) => { const phase = (t * 0.18 + i / particles.length) % 1; const slit = i % 2 ? 0.58 : -0.58; p.position.set(-4.4 + phase * 8.1, slit + Math.sin(phase * Math.PI) * (settings.current.observePath ? 0.12 : 0.68), Math.sin(i * 12.4) * 0.16); p.visible = phase > 0.38; }); });
      camera.position.set(0, 2.5, 13.5);
    }

    else if (variant === "spaghettification") {
      // Rebuilt against the user's 28-second video: a compact star approaches
      // from the left, stretches into a narrow tidal filament, curls around the
      // horizon, then feeds a broad, turbulent, edge-on accretion flow.
      const hole = new THREE.Group();
      const horizon = new THREE.Mesh(new THREE.SphereGeometry(0.72, isLowMemory ? 64 : 144, isLowMemory ? 40 : 88), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
      hole.add(horizon);
      const photonRing = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.018, 8, isLowMemory ? 128 : 256), new THREE.MeshBasicMaterial({ color: 0xffe4bd, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, toneMapped: false }));
      photonRing.rotation.set(1.18, 0.05, -0.12);
      hole.add(photonRing);
      const hotRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.052, 10, isLowMemory ? 128 : 256), new THREE.MeshBasicMaterial({ color: 0xff8a43, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      hotRim.rotation.copy(photonRing.rotation);
      hole.add(hotRim);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: 0xff9b55, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      halo.scale.set(2.8, 2.8, 1);
      hole.add(halo);
      scene.add(hole);

      // Almost edge-on, tilted accretion disc; it grows into view only after
      // the star has been disrupted, rather than appearing as a permanent ring.
      const disk = accretionDisk(0.94, 2.65);
      disk.rotation.set(1.34, 0.04, -0.34);
      disk.scale.setScalar(0.001);
      const diskMaterial = disk.material as THREE.ShaderMaterial;

      const starRadius = 0.46;
      const starGeometry = new THREE.SphereGeometry(starRadius, isLowMemory ? 48 : 112, isLowMemory ? 32 : 72);
      const starBase = (starGeometry.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
      // A self-luminous plasma photosphere: no specular highlights or clearcoat,
      // which were making the disrupted star read like a polished rubber ball.
      const starMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 1 },
        },
        transparent: true,
        depthWrite: true,
        toneMapped: false,
        vertexShader: `
          varying vec3 vLocal;
          varying vec3 vNormalView;
          varying vec3 vView;
          varying vec2 vUv;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vLocal = position;
            vNormalView = normalize(normalMatrix * normal);
            vView = normalize(-mv.xyz);
            vUv = uv;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacity;
          varying vec3 vLocal;
          varying vec3 vNormalView;
          varying vec3 vView;
          varying vec2 vUv;
          float hash31(vec3 p) {
            p = fract(p * 0.1031);
            p += dot(p, p.yzx + 33.33);
            return fract((p.x + p.y) * p.z);
          }
          float noise3(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x),
                  mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),
              mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x),
                  mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y), f.z);
          }
          void main() {
            vec3 n = normalize(vNormalView);
            float facing = max(dot(n, normalize(vView)), 0.0);
            vec3 p = normalize(vLocal) * 4.2;
            p += vec3(uTime * 0.035, -uTime * 0.018, uTime * 0.027);
            float broad = noise3(p * 1.7);
            float cells = noise3(p * 5.5 + broad * 1.8);
            float granules = noise3(p * 18.0 + uTime * 0.012);
            float filaments = noise3(p * vec3(34.0, 13.0, 29.0) + vec3(0.0, uTime * 0.08, 0.0));
            float heat = broad * 0.22 + cells * 0.34 + granules * 0.29 + filaments * 0.15;
            heat = smoothstep(0.27, 0.78, heat);
            vec3 deep = vec3(0.24, 0.018, 0.004);
            vec3 orange = vec3(1.0, 0.105, 0.012);
            vec3 gold = vec3(1.0, 0.48, 0.075);
            vec3 whiteHot = vec3(1.0, 0.86, 0.56);
            vec3 color = mix(deep, orange, smoothstep(0.02, 0.62, heat));
            color = mix(color, gold, smoothstep(0.48, 0.86, heat) * 0.82);
            color = mix(color, whiteHot, smoothstep(0.84, 0.99, heat) * 0.52);
            float limb = 0.20 + 0.80 * pow(facing, 0.48);
            float edge = pow(1.0 - facing, 2.2);
            color *= limb;
            color += vec3(1.0, 0.22, 0.035) * edge * 0.32;
            float alpha = uOpacity * (0.88 + 0.12 * heat);
            gl_FragColor = vec4(color * (1.15 + heat * 1.25), alpha);
          }
        `,
      });
      const star = new THREE.Mesh(starGeometry, starMaterial);
      scene.add(star);
      const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: 0xff8a3d, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false }));
      starHalo.scale.set(1.32, 1.32, 1);
      star.add(starHalo);

      // Dynamic curved centreline and a cloud of parcels around it: no straight
      // line through the hole and no particles passing through the event horizon.
      const segments = isLowMemory ? 112 : 256;
      const tubeRadial = 10;
      const tubePositions = new Float32Array((segments + 1) * (tubeRadial + 1) * 3);
      const tubeUvs = new Float32Array((segments + 1) * (tubeRadial + 1) * 2);
      const tubeIndices: number[] = [];
      for (let i = 0; i <= segments; i++) {
        for (let j = 0; j <= tubeRadial; j++) {
          const v = i * (tubeRadial + 1) + j;
          tubeUvs[v * 2] = i / segments;
          tubeUvs[v * 2 + 1] = j / tubeRadial;
          if (i < segments && j < tubeRadial) {
            const a = v, b = v + tubeRadial + 1;
            tubeIndices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      const tubeGeometry = new THREE.BufferGeometry();
      tubeGeometry.setAttribute("position", new THREE.BufferAttribute(tubePositions, 3));
      tubeGeometry.setAttribute("uv", new THREE.BufferAttribute(tubeUvs, 2));
      tubeGeometry.setIndex(tubeIndices);
      const filamentMaterial = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uHeat: { value: 0 } },
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacity;
          uniform float uHeat;
          varying vec2 vUv;
          void main() {
            float around = abs(vUv.y - 0.5) * 2.0;
            float edge = 1.0 - smoothstep(0.68, 1.0, around);
            float turbulence = 0.5 + 0.5 * sin(vUv.x * 116.0 - uTime * 1.7 + sin(vUv.y * 31.0 + uTime) * 2.2);
            float knots = 0.5 + 0.5 * sin(vUv.x * 43.0 + sin(vUv.x * 91.0 - uTime * 0.7) * 2.5);
            vec3 darkGas = vec3(0.32, 0.018, 0.004);
            vec3 hotGas = vec3(1.0, 0.16, 0.025);
            vec3 core = vec3(1.0, 0.78, 0.39);
            vec3 color = mix(darkGas, hotGas, 0.36 + turbulence * 0.48);
            color = mix(color, core, pow(1.0 - around, 5.0) * (0.48 + 0.42 * knots));
            float alpha = edge * uOpacity * (0.36 + 0.5 * turbulence) * (0.68 + 0.32 * knots);
            gl_FragColor = vec4(color * (1.15 + uHeat * 0.4), alpha);
          }
        `,
      });
      const filament = new THREE.Mesh(tubeGeometry, filamentMaterial);
      filament.frustumCulled = false;
      scene.add(filament);

      // Dense micro-particle field. The count is deliberately capped for browser safety;
      // sub-pixel points plus shader-driven gas provide the visual density of a continuum.
      const debrisCount = isLowMemory ? 24000 : 90000;
      const debrisPositions = new Float32Array(debrisCount * 3);
      const debrisPhase = new Float32Array(debrisCount);
      const debrisSide = new Float32Array(debrisCount);
      const debrisGeo = new THREE.BufferGeometry();
      for (let i = 0; i < debrisCount; i++) { debrisPhase[i] = Math.random(); debrisSide[i] = (Math.random() - 0.5) * 2; }
      debrisGeo.setAttribute("position", new THREE.BufferAttribute(debrisPositions, 3));
      const debrisMaterial = new THREE.PointsMaterial({ color: 0xffc58b, map: glowTexture, size: isLowMemory ? 0.006 : 0.0048, transparent: true, opacity: 0, alphaTest: 0.01, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
      const debris = new THREE.Points(debrisGeo, debrisMaterial);
      debris.frustumCulled = false;
      scene.add(debris);

      // Diffuse, clumpy orange-red gas along the inclined plane, matching the
      // long turbulent structure in the last half of the reference video.
      const cloudCount = isLowMemory ? 36000 : 140000;
      const cloudPositions = new Float32Array(cloudCount * 3);
      const cloudPhase = new Float32Array(cloudCount);
      const cloudSide = new Float32Array(cloudCount);
      const cloudGeo = new THREE.BufferGeometry();
      for (let i = 0; i < cloudCount; i++) { cloudPhase[i] = Math.random(); cloudSide[i] = (Math.random() - 0.5) * 2; }
      cloudGeo.setAttribute("position", new THREE.BufferAttribute(cloudPositions, 3));
      const cloudMaterial = new THREE.PointsMaterial({ color: 0xff713d, map: glowTexture, size: isLowMemory ? 0.009 : 0.007, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
      const cloud = new THREE.Points(cloudGeo, cloudMaterial);
      cloud.frustumCulled = false;
      scene.add(cloud);

      // Ballistic-looking tidal trajectory: material leaves the star's inner
      // hemisphere, falls toward periapsis, then sweeps around the hole. The
      // stream never interpolates through the horizon.
      const streamPoint = (u: number, p: number) => {
        const starX = -5.55 + 3.75 * THREE.MathUtils.smoothstep(p, 0.02, 0.78);
        const starY = 0.16 + 0.22 * Math.sin(p * Math.PI * 1.25);
        const feed = THREE.MathUtils.smoothstep(p, 0.18, 0.62);
        const entryX = starX + 0.34;
        const entryY = starY;
        const join = 0.38;
        if (u < join) {
          const q = u / join;
          const eased = q * q * (3 - 2 * q);
          return new THREE.Vector3(
            THREE.MathUtils.lerp(entryX, -1.12, eased),
            THREE.MathUtils.lerp(entryY, 0, eased) + Math.sin(q * Math.PI) * 0.045,
            Math.sin(q * Math.PI * 2) * 0.035
          );
        }
        const q = (u - join) / (1 - join);
        const theta = Math.PI + q * 2.28;
        const radius = 1.16 + 0.16 * Math.sin(q * Math.PI);
        return new THREE.Vector3(
          Math.cos(theta) * radius,
          Math.sin(theta) * radius * 0.72,
          0.10 * Math.sin(q * 7.5)
        );
      };

      animated.push((t) => {
        const p = THREE.MathUtils.clamp(settings.current.progress, 0, 1);
        const stretch = THREE.MathUtils.smoothstep(p, 0.12, 0.72);
        const wrap = THREE.MathUtils.smoothstep(p, 0.48, 0.9);
        const diskGrowth = THREE.MathUtils.smoothstep(p, 0.58, 0.96);

        // Tidal deformation acts on the star itself: the hemisphere facing
        // the black hole is pulled into a neck and a narrow leading tongue,
        // while the dense central core remains rounded instead of becoming rubber.
        const starX = -5.55 + 3.75 * THREE.MathUtils.smoothstep(p, 0.02, 0.78);
        const starY = 0.16 + 0.22 * Math.sin(p * Math.PI * 1.25);
        star.position.set(starX, starY, 0);
        star.rotation.z = -0.025 - p * 0.11;
        const attr = starGeometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          const x = starBase[i * 3]!, y = starBase[i * 3 + 1]!, z = starBase[i * 3 + 2]!;
          const axial = x / starRadius;
          const near = Math.pow(THREE.MathUtils.smoothstep(axial, -0.18, 0.98), 2.15);
          const far = Math.pow(THREE.MathUtils.smoothstep(-axial, 0.35, 1), 2.0);
          const pull = stretch * near * 0.92 - stretch * far * 0.12;
          const neck = 1 - stretch * near * 0.52;
          const ripple = stretch * 0.012 * Math.sin(axial * 22 + y * 18 + z * 15 + t * 2.4);
          attr.setXYZ(i, x + pull + ripple, y * neck + ripple * 0.28, z * neck - ripple * 0.2);
        }
        attr.needsUpdate = true;
        starGeometry.computeVertexNormals();
        starGeometry.computeBoundingSphere();
        starMaterial.uniforms.uOpacity.value = 1 - THREE.MathUtils.smoothstep(p, 0.78, 0.99) * 0.96;
        starMaterial.uniforms.uTime.value = t;
        starHalo.scale.setScalar(1.32 + stretch * 0.12);
        starHalo.material.opacity = 0.18 + stretch * 0.08;

        hole.rotation.y = t * 0.01;
        (diskMaterial.uniforms.uTime as THREE.IUniform<number>).value = t;
        disk.scale.setScalar(0.001 + diskGrowth);

        const centres: THREE.Vector3[] = [];
        for (let i = 0; i <= segments; i++) centres.push(streamPoint(i / segments, p));
        for (let i = 0; i <= segments; i++) {
          const u = i / segments;
          const tangent = centres[Math.min(segments, i + 1)]!.clone().sub(centres[Math.max(0, i - 1)]!).normalize();
          let normal = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 0, 1)).normalize();
          if (normal.lengthSq() < 0.001) normal = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
          const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
          const width = (0.012 + 0.082 * Math.pow(Math.sin(Math.PI * u), 0.72) * (0.34 + wrap))
            * (1 - diskGrowth * 0.28);
          for (let j = 0; j <= tubeRadial; j++) {
            const a = j / tubeRadial * Math.PI * 2;
            const offset = normal.clone().multiplyScalar(Math.cos(a) * width)
              .add(binormal.clone().multiplyScalar(Math.sin(a) * width * 0.78));
            const v = (i * (tubeRadial + 1) + j) * 3;
            tubePositions[v] = centres[i]!.x + offset.x;
            tubePositions[v + 1] = centres[i]!.y + offset.y;
            tubePositions[v + 2] = centres[i]!.z + offset.z;
          }
        }
        tubeGeometry.attributes.position.needsUpdate = true;
        tubeGeometry.computeVertexNormals();
        filamentMaterial.uniforms.uTime.value = t;
        filamentMaterial.uniforms.uOpacity.value = (0.48 + wrap * 0.48) * (1 - diskGrowth * 0.22);
        filamentMaterial.uniforms.uHeat.value = stretch;

        for (let i = 0; i < debrisCount; i++) {
          const u = (debrisPhase[i]! + t * 0.018) % 1;
          const q = streamPoint(u, p);
          const width = 0.018 + 0.12 * Math.sin(Math.PI * u) * (0.35 + wrap);
          const side = debrisSide[i]!;
          const twist = u * 18 + t * 0.8 + side * 4;
          debrisPositions[i * 3] = q.x + Math.cos(twist) * width * side * 0.32;
          debrisPositions[i * 3 + 1] = q.y + side * width + Math.sin(twist) * width * 0.24;
          debrisPositions[i * 3 + 2] = q.z + Math.sin(twist * 0.7) * width * 0.72;
        }
        debrisGeo.attributes.position.needsUpdate = true;
        debrisMaterial.opacity = 0.12 + wrap * 0.78;

        const axis = -0.58, ca = Math.cos(axis), sa = Math.sin(axis);
        for (let i = 0; i < cloudCount; i++) {
          const sideSeed = cloudSide[i]!;
          const phase = (cloudPhase[i]! + t * (0.0025 + 0.0035 / (0.35 + sideSeed * 0.5 + 0.6))) % 1;
          const radius = 1.05 + phase * (1.15 + diskGrowth * 3.25);
          const angle = phase * Math.PI * 2 + sideSeed * 0.7 + t * (0.08 + 0.12 / radius);
          const clump = 0.72 + 0.28 * Math.sin(phase * 31 + sideSeed * 13);
          const radialJitter = sideSeed * (0.06 + diskGrowth * 0.16);
          const x = Math.cos(angle) * (radius + radialJitter) * clump;
          const y = Math.sin(angle) * (radius + radialJitter) * 0.42 * clump;
          const z = Math.sin(angle * 2.1 + t * 0.6 + sideSeed * 5) * (0.07 + diskGrowth * 0.24);
          cloudPositions[i * 3] = x * ca - y * sa;
          cloudPositions[i * 3 + 1] = x * sa + y * ca;
          cloudPositions[i * 3 + 2] = z;
        }
        cloudGeo.attributes.position.needsUpdate = true;
        cloudMaterial.opacity = diskGrowth * 0.32;
        cloudMaterial.size = (isLowMemory ? 0.009 : 0.007) + diskGrowth * 0.0015;
      });
      camera.position.set(-0.55, 1.15, 13.6);
    }

    if (overviewRaymarch) { camera.fov = 2 * Math.atan(0.9) * 180 / Math.PI; camera.updateProjectionMatrix(); }

    let dragging = false, lastX = 0, lastY = 0, yaw = Math.atan2(camera.position.x, camera.position.z), pitch = 0;
    let cameraRadius = camera.position.length();
    const basePhi = Math.acos(THREE.MathUtils.clamp(camera.position.y / cameraRadius, -1, 1));
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartDistance = 0;
    let pinchStartRadius = cameraRadius;
    const pointerDistance = () => {
      const points = Array.from(activePointers.values());
      if (points.length < 2) return 0;
      return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    };
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";
    const pointerDown = (event: PointerEvent) => {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      renderer.domElement.setPointerCapture(event.pointerId);
      if (activePointers.size === 1) {
        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
      } else if (activePointers.size === 2) {
        dragging = false;
        pinchStartDistance = Math.max(1, pointerDistance());
        pinchStartRadius = cameraRadius;
      }
    };
    const pointerMove = (event: PointerEvent) => {
      if (!activePointers.has(event.pointerId)) return;
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activePointers.size >= 2) {
        const distance = pointerDistance();
        if (pinchStartDistance > 0) cameraRadius = THREE.MathUtils.clamp(pinchStartRadius * pinchStartDistance / Math.max(1, distance), 6, 28);
        return;
      }
      if (!dragging) return;
      yaw += (event.clientX - lastX) * 0.006;
      pitch = THREE.MathUtils.clamp(pitch + (event.clientY - lastY) * 0.004, -0.85, 0.85);
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const pointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        dragging = true;
        lastX = remaining.x;
        lastY = remaining.y;
      } else {
        dragging = false;
        pinchStartDistance = 0;
      }
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      cameraRadius = THREE.MathUtils.clamp(cameraRadius * (event.deltaY > 0 ? 1.08 : 0.92), 6, 28);
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);
    renderer.domElement.addEventListener("wheel", wheel, { passive: false });

    let frame = 0;
    let inViewport = true;
    let elapsedTime = 0;
    let lastFrameTime = performance.now();
    const animate = () => {
      if (!inViewport) { frame = 0; return; }
      frame = requestAnimationFrame(animate);
      const now = performance.now();
      const frameInterval = settings.current.running ? (isLowMemory ? 1000 / 30 : 1000 / 45) : 1000 / 12;
      if (now - lastFrameTime < frameInterval) return;
      const deltaTime = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      if (settings.current.running) elapsedTime += deltaTime;
      const t = elapsedTime;
      stars.rotation.y = t * 0.002;
      (stars.material as THREE.PointsMaterial).opacity = 0.82 + Math.sin(t * 0.55) * 0.08;
      key.intensity = 1.3 + Math.max(0.2, settings.current.intensity) * 0.45;
      animated.forEach(update => update(t));
      const phi = THREE.MathUtils.clamp(basePhi + pitch, 0.2, Math.PI - 0.2);
      camera.position.set(cameraRadius * Math.sin(phi) * Math.sin(yaw), cameraRadius * Math.cos(phi), cameraRadius * Math.sin(phi) * Math.cos(yaw));
      camera.lookAt(target);
      if (rayUniforms) {
        const forward = camera.getWorldDirection(new THREE.Vector3());
        const worldUp = new THREE.Vector3(0, 1, 0);
        const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();
        const up = new THREE.Vector3().crossVectors(right, forward).normalize();
        rayUniforms.uCamPos.value.copy(camera.position).multiplyScalar(1 / rayHoleRadius);
        rayUniforms.uCamRot.value.set(right.x, up.x, forward.x, right.y, up.y, forward.y, right.z, up.z, forward.z);
        renderer.getDrawingBufferSize(rayUniforms.uRes.value);
        rayUniforms.uTime.value = t;
        rayUniforms.uSimT.value = t * 30;
        renderer.clear();
        renderer.render(rayScene, rayCamera);
        renderer.clearDepth();
        renderer.render(scene, camera);
      } else {
        renderer.render(scene, camera);
      }
    };
    animate();
    const visibilityObserver = new IntersectionObserver((entries) => {
      const nextVisible = entries.some(entry => entry.isIntersecting);
      if (!nextVisible && inViewport) {
        inViewport = false;
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (nextVisible && !inViewport) {
        inViewport = true;
        lastFrameTime = performance.now();
        animate();
      }
    }, { rootMargin: "140px 0px" });
    visibilityObserver.observe(root);

    const resize = () => { const w = Math.max(1, root.clientWidth); camera.aspect = w / height; camera.updateProjectionMatrix(); renderer.setSize(w, height); if (rayUniforms) renderer.getDrawingBufferSize(rayUniforms.uRes.value); };
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibilityObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      renderer.domElement.removeEventListener("wheel", wheel);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material?.dispose());
        }
      });
      rayGeometry?.dispose();
      rayMaterial?.dispose();
      renderer.dispose();
      glowTexture.dispose();
      plasmaTexture.dispose();
      renderer.domElement.remove();
    };
  }, [variant, height, visible, retryToken]);

  return (
    <div ref={host} className="relative w-full overflow-hidden rounded-lg border border-white/10 bg-[#030711]" style={{ height }} aria-label="Интерактивная трёхмерная физическая симуляция">
      {!visible && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center text-xs text-slate-300/70">3D-сцена загрузится при прокрутке к ней</div>}
      {webglUnavailable && <div className="absolute inset-0 z-20 grid place-items-center bg-[#030711]/95 p-6 text-center" role="alert"><div className="max-w-sm"><p className="text-sm font-semibold text-white">3D-графика недоступна</p><p className="mt-2 text-xs leading-relaxed text-slate-300">Браузер не смог создать WebGL-контекст. Проверь аппаратное ускорение браузера и попробуй запустить сцену ещё раз.</p><button type="button" onClick={() => { setWebglUnavailable(false); setRetryToken((value) => value + 1); }} className="mt-4 rounded-md border border-cyan-200/30 px-4 py-2 text-xs text-cyan-100 transition-colors hover:bg-cyan-200/10 focus-visible:outline-2 focus-visible:outline-cyan-200">Повторить запуск</button></div></div>}
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded-full border border-cyan-200/15 bg-slate-950/60 px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-100/80 backdrop-blur">
        <span className="size-1.5 animate-pulse rounded-full bg-cyan-300" /> 3D · realtime
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-md border border-white/10 bg-slate-950/55 px-2.5 py-1.5 text-[10px] text-slate-300/75 backdrop-blur">Перетаскивайте · колесо мыши — масштаб</div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_35%,rgba(1,5,14,0.28)_100%)]" />
    </div>
  );
}
