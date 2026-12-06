import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { SliderField, ValueCard } from "@/components/lab/ExperimentUI";

type Group = "Гравитация" | "Плазма и излучение" | "Галактики" | "Жизненный цикл звёзд" | "Нейтронные звёзды";
type Lab = { id: string; group: Group; title: string; summary: string; mechanism: string; formula: string; color: number; mode: "orbit" | "field" | "spiral" | "star" | "shell" | "flow" | "disk" | "layers"; };

const LABS: Lab[] = [
  { id:"resonance", group:"Гравитация", title:"Орбитальный резонанс", summary:"Два тела обращаются вокруг центральной массы и периодически сближаются в повторяющихся конфигурациях.", mechanism:"Резонанс возникает, когда периоды обращения соотносятся как небольшие целые числа. Повторяющиеся гравитационные возмущения могут усиливать или ограничивать изменения орбит.", formula:"T₁ / T₂ = p / q", color:0x67d9ff, mode:"orbit" },
  { id:"trojans", group:"Гравитация", title:"Троянские астероиды", summary:"Малые тела движутся возле точек L4 и L5 системы двух массивных объектов.", mechanism:"В системе отсчёта, вращающейся вместе с двумя большими телами, области L4 и L5 находятся примерно на 60° впереди и позади меньшего тела.", formula:"L₄, L₅: ±60°", color:0xffc36b, mode:"orbit" },
  { id:"slingshot", group:"Гравитация", title:"Гравитационный манёвр", summary:"Аппарат проходит рядом с движущейся планетой и меняет скорость относительно звезды.", mechanism:"В системе планеты скорость аппарата до и после пролёта примерно одинакова по модулю, но меняет направление. В системе звезды аппарат может получить или потерять энергию.", formula:"Δv⃗ = v⃗после − v⃗до", color:0x67d9ff, mode:"orbit" },
  { id:"roche", group:"Гравитация", title:"Полости Роша", summary:"Две звезды формируют общую гравитационную конфигурацию; вещество может перетекать через внутреннюю точку Лагранжа.", mechanism:"Полость Роша — область, где вещество связано с компонентом двойной системы во вращающейся системе отсчёта.", formula:"Rᴸ / a = f(q)", color:0xffa66b, mode:"disk" },
  { id:"tidal", group:"Гравитация", title:"Приливное разрушение звезды", summary:"Разность гравитационного ускорения растягивает звезду и формирует длинный поток вещества.", mechanism:"Приливное поле сильнее действует на ближнюю сторону объекта. Если приливные силы превосходят его собственную гравитацию и прочность, звезда разрушается.", formula:"Δa ≈ 2GML / r³", color:0xff8a65, mode:"flow" },

  { id:"reconnection", group:"Плазма и излучение", title:"Магнитное пересоединение", summary:"Противоположно направленные магнитные поля перестраиваются, высвобождая энергию в плазме.", mechanism:"В тонком токовом слое магнитная топология меняется; часть магнитной энергии переходит в движение и нагрев частиц.", formula:"∂B⃗ / ∂t = −∇ × E⃗", color:0x6de5ff, mode:"field" },
  { id:"kelvin", group:"Плазма и излучение", title:"Неустойчивость Кельвина — Гельмгольца", summary:"На границе двух потоков с разными скоростями вырастают вихри.", mechanism:"Сдвиг скорости на границе сред может усиливаться в волны и вихревые структуры. Подобные процессы встречаются в астрофизической плазме.", formula:"Δv = v₁ − v₂", color:0x79caff, mode:"flow" },
  { id:"rayleigh", group:"Плазма и излучение", title:"Неустойчивость Рэлея — Тейлора", summary:"На границе ускоряемых сред образуются пальцеобразные структуры и облака.", mechanism:"Неустойчивость возникает, когда более плотная среда ускоряется через менее плотную. Малые возмущения границы растут.", formula:"γ² ≈ Akg", color:0xffa36b, mode:"flow" },
  { id:"mri", group:"Плазма и излучение", title:"Турбулентность аккреционного диска", summary:"Магнитные возмущения создают турбулентность и помогают переносить угловой момент.", mechanism:"Магнито-ротационная неустойчивость может развиваться в дифференциально вращающемся диске с достаточно слабым магнитным полем.", formula:"dΩ / dR < 0", color:0xffc06b, mode:"disk" },
  { id:"shock", group:"Плазма и излучение", title:"Ударная волна в межзвёздном газе", summary:"Фронт сжатия распространяется через газовое облако, нагревая и уплотняя вещество.", mechanism:"При сверхзвуковом движении возмущение не успевает распространяться вперёд плавно и формирует ударный фронт с резким изменением параметров газа.", formula:"M = v / cₛ > 1", color:0xff8c63, mode:"shell" },

  { id:"densitywaves", group:"Галактики", title:"Спиральные волны плотности", summary:"Области повышенной плотности проходят через звёздный диск и формируют спиральный рисунок.", mechanism:"Спиральные рукава могут быть волнами плотности: звёзды и газ проходят через них, а не обязательно остаются в одном рукаве.", formula:"Ωₚ ≠ Ω(R)", color:0x7daaff, mode:"spiral" },
  { id:"bar", group:"Галактики", title:"Перемычка галактики", summary:"Звёзды вытягивают орбиты в центральную продолговатую структуру.", mechanism:"Гравитационные взаимодействия в диске могут формировать бар, который перераспределяет угловой момент и влияет на движение газа.", formula:"L = Iω", color:0xffbd78, mode:"spiral" },
  { id:"streams", group:"Галактики", title:"Приливные звёздные потоки", summary:"Гравитация галактики вытягивает звёзды из шарового скопления в длинные потоки.", mechanism:"Звёзды, покидающие скопление через области приливного выхода, постепенно формируют ведущий и отстающий хвосты.", formula:"rₜ ∝ (M / ρ)¹ᐟ³", color:0x8bbaff, mode:"flow" },
  { id:"warp", group:"Галактики", title:"Изогнутый диск галактики", summary:"Внешние области галактического диска отклоняются от общей плоскости.", mechanism:"Взаимодействия с соседями, аккреция газа и несферичность гало могут вызывать изгиб и прецессию диска.", formula:"z(R, φ) ≠ 0", color:0x8b9dff, mode:"spiral" },
  { id:"differential", group:"Галактики", title:"Дифференциальное вращение", summary:"Внутренние области диска обращаются быстрее внешних, постепенно закручивая структуру.", mechanism:"Угловая скорость зависит от радиуса. Вещество на разных орбитах имеет разные периоды обращения.", formula:"Ω(R) = v(R) / R", color:0x72c9ff, mode:"spiral" },

  { id:"protostar", group:"Жизненный цикл звёзд", title:"Протозвезда", summary:"Газ и пыль сжимаются под действием гравитации, формируя молодую звезду и диск.", mechanism:"Коллапс облака повышает плотность и температуру центральной области. Вещество продолжает поступать через аккреционный диск.", formula:"Egrav ≈ −GM² / R", color:0xffb36b, mode:"disk" },
  { id:"convection", group:"Жизненный цикл звёзд", title:"Конвекция красного сверхгиганта", summary:"Гигантские горячие и холодные ячейки перемещаются по поверхности звезды.", mechanism:"Плавучесть переносит энергию: горячее вещество поднимается, остывает и опускается обратно. В сверхгигантах ячейки могут быть огромными.", formula:"Fconv ∝ ρ cₚ v ΔT", color:0xff875e, mode:"star" },
  { id:"planetary", group:"Жизненный цикл звёзд", title:"Планетарная туманность", summary:"Умирающая звезда сбрасывает внешние оболочки, а горячее ядро освещает расширяющийся газ.", mechanism:"Ионизующее излучение центрального остатка заставляет выброшенную оболочку светиться. Название не означает, что туманность связана с планетами.", formula:"R = vₑⱼ t", color:0x78d9ff, mode:"shell" },
  { id:"crystal", group:"Жизненный цикл звёзд", title:"Кристаллизация белого карлика", summary:"При остывании плотная плазма в недрах белого карлика постепенно кристаллизуется.", mechanism:"Ионная смесь в плотной вырожденной материи может перейти в кристаллическую фазу, выделяя скрытую теплоту и меняя темп охлаждения.", formula:"Γ = Z²e² / (a kBT)", color:0x9edbff, mode:"layers" },
  { id:"wind", group:"Жизненный цикл звёзд", title:"Звёздный ветер", summary:"Звезда непрерывно теряет вещество, создавая расширяющийся поток частиц.", mechanism:"Излучение, нагрев и магнитные процессы могут ускорять частицы от звёздной поверхности в окружающее пространство.", formula:"Ṁ = 4πr²ρv", color:0xffbd72, mode:"flow" },

  { id:"starquake", group:"Нейтронные звёзды", title:"Звездотрясение", summary:"Напряжение в сверхплотной коре нейтронной звезды может привести к внезапной перестройке поверхности.", mechanism:"Кора постепенно накапливает напряжение из-за вращения и магнитных сил. Её хрупкое разрушение может сопровождаться энергетической вспышкой.", formula:"E ≈ ½ k(Δx)²", color:0xffa06b, mode:"shell" },
  { id:"glitch", group:"Нейтронные звёзды", title:"Глитч пульсара", summary:"Период вращения пульсара внезапно немного уменьшается, после чего звезда возвращается к медленному торможению.", mechanism:"Глитчи связывают с обменом угловым моментом между корой и внутренней сверхтекучей компонентой. Механизм отдельных событий остаётся предметом исследований.", formula:"ΔΩ / Ω > 0", color:0x78dfff, mode:"star" },
  { id:"hotspots", group:"Нейтронные звёзды", title:"Горячие полюса пульсара", summary:"Горячие области возле магнитных полюсов вращаются и периодически оказываются обращены к наблюдателю.", mechanism:"Потоки частиц в магнитосфере могут нагревать полярные области. Их вращение создаёт периодическую переменность рентгеновского излучения.", formula:"P = 2π / Ω", color:0xffb36b, mode:"star" },
  { id:"cooling", group:"Нейтронные звёзды", title:"Остывание нейтронной звезды", summary:"Поверхность молодой нейтронной звезды постепенно остывает, а её тепловое излучение меняется.", mechanism:"Нейтрино уносят значительную часть энергии на ранних этапах. Позже всё важнее становится охлаждение поверхности фотонами.", formula:"Cᵥ dT/dt = −Lν − Lγ", color:0x83cfff, mode:"layers" },
  { id:"interior", group:"Нейтронные звёзды", title:"Внутреннее строение нейтронной звезды", summary:"Разрез показывает кору и плотные внутренние области, свойства которых изучают по моделям ядерного вещества.", mechanism:"С ростом глубины плотность возрастает. Возможны сверхтекучесть нейтронов и сверхпроводимость протонов; точный состав ядра пока не установлен.", formula:"P = P(ρ)", color:0x9bbcff, mode:"layers" },
];

function Scene({ lab, intensity, progress, running }: { lab: Lab; intensity: number; progress: number; running: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ intensity, progress, running });
  state.current = { intensity, progress, running };

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch { return; }
    const low = window.matchMedia("(max-width: 768px)").matches;
    renderer.setPixelRatio(Math.min(low ? 1 : 1.5, window.devicePixelRatio || 1));
    renderer.setSize(root.clientWidth, 470);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    root.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030711);
    const camera = new THREE.PerspectiveCamera(42, root.clientWidth / 470, 0.1, 120);
    camera.position.set(0, 5.8, 13);
    const target = new THREE.Vector3();
    scene.add(new THREE.HemisphereLight(0x9fcaff, 0x080b18, 1.5));
    const key = new THREE.PointLight(lab.color, 85, 35, 2);
    key.position.set(3, 5, 4); scene.add(key);
    scene.add(new THREE.AmbientLight(0x6688aa, 0.45));

    const group = new THREE.Group(); scene.add(group);
    const mats = {
      core: new THREE.MeshStandardMaterial({ color: lab.color, emissive: lab.color, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.15 }),
      dim: new THREE.LineBasicMaterial({ color: lab.color, transparent: true, opacity: 0.28 }),\n      dimMesh: new THREE.MeshBasicMaterial({ color: lab.color, transparent: true, opacity: 0.28, wireframe: true }),
      particle: new THREE.PointsMaterial({ color: lab.color, size: low ? 0.07 : 0.095, transparent: true, opacity: 0.88, sizeAttenuation: true }),
      warm: new THREE.MeshStandardMaterial({ color: 0xffa45f, emissive: 0xff572e, emissiveIntensity: 0.6, roughness: 0.45 }),
    };
    const sphere = (radius: number, material = mats.core) => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, low ? 24 : 40, low ? 16 : 28), material); group.add(mesh); return mesh; };
    const line = (points: THREE.Vector3[], material = mats.dim) => { const obj = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material); group.add(obj); return obj; };
    const orbit = (radius: number, tilt = 0, material = mats.dim) => {
      const pts: THREE.Vector3[] = [];
      for (let i=0;i<=240;i++){ const a=i/240*Math.PI*2; pts.push(new THREE.Vector3(Math.cos(a)*radius, Math.sin(a)*radius*Math.sin(tilt), Math.sin(a)*radius*Math.cos(tilt))); }
      return line(pts, material);
    };
    const count = low ? 700 : 1700;
    const positions = new Float32Array(count*3);
    const seeds = Array.from({length:count},()=>({a:Math.random()*Math.PI*2,r:1.5+Math.random()*5.5,h:(Math.random()-.5)*2.8,s:0.3+Math.random()*1.4}));
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
    const particles = new THREE.Points(geo,mats.particle); group.add(particles);
    const moving: Array<(t:number)=>void> = [];

    if (lab.mode === "orbit") {
      sphere(0.75); sphere(0.24,mats.warm).position.set(3.3,0,0); orbit(3.3,0.12);
      const second=sphere(0.12,mats.warm); orbit(4.6,0.35);
      moving.push(t=>{ const a=t*0.55+state.current.progress*6.28; second.position.set(Math.cos(a)*4.6,Math.sin(a)*0.55,Math.sin(a)*4.6); });
    } else if (lab.mode === "field") {
      sphere(0.9);
      for(let k=0;k<13;k++){ const y=(k-6)*0.22; line([new THREE.Vector3(-4,y,0),new THREE.Vector3(-2,y+Math.sin(k)*0.4,0.3),new THREE.Vector3(0,y+Math.cos(k)*0.7,0),new THREE.Vector3(2,y-Math.sin(k)*0.4,-0.3),new THREE.Vector3(4,y,0)]); }
    } else if (lab.mode === "spiral") {
      sphere(0.55);
      for(let arm=0;arm<3;arm++){ const pts:THREE.Vector3[]=[]; for(let i=0;i<360;i++){const a=i/360*5.5*Math.PI+arm*Math.PI*2/3;const r=0.25+i/360*5.4;pts.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(i*.06+arm)*.12,Math.sin(a)*r));} line(pts,new THREE.LineBasicMaterial({color:lab.color,transparent:true,opacity:.72})); }
    } else if (lab.mode === "star") {
      const star=sphere(1.65); const shell=new THREE.Mesh(new THREE.SphereGeometry(1.82,32,24),new THREE.MeshBasicMaterial({color:lab.color,transparent:true,opacity:.12,side:THREE.BackSide}));group.add(shell);
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const pts:THREE.Vector3[]=[];for(let j=0;j<60;j++){const q=j/59*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(q)*1.7*Math.cos(a),Math.sin(q)*1.7,Math.cos(q)*1.7*Math.sin(a)));}line(pts);}
      moving.push(t=>{star.rotation.y=t*.15;star.rotation.x=Math.sin(t*.2)*.08;});
    } else if (lab.mode === "shell") {
      sphere(0.7,mats.warm);
      const shell=new THREE.Mesh(new THREE.SphereGeometry(2.6,36,24),new THREE.MeshBasicMaterial({color:lab.color,wireframe:true,transparent:true,opacity:.3}));group.add(shell);
      moving.push(t=>{const scale=1+Math.sin(t*.55+state.current.progress*4)*.12*state.current.intensity;shell.scale.setScalar(scale);});
    } else if (lab.mode === "layers") {
      sphere(1.55,mats.warm);
      sphere(1.12); const core=sphere(.62,new THREE.MeshStandardMaterial({color:0xf1f7ff,emissive:lab.color,emissiveIntensity:.5}));
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1.85,.045,8,120),mats.dimMesh);ring.rotation.x=Math.PI/2;group.add(ring);
      moving.push(t=>{ring.rotation.z=t*.12;core.rotation.y=t*.18;});
    } else if (lab.mode === "disk") {
      sphere(.72);
      for(let r=1.3;r<4.8;r+=.28){const tor=new THREE.Mesh(new THREE.TorusGeometry(r,.025,5,100),new THREE.MeshBasicMaterial({color:lab.color,transparent:true,opacity:.34}));tor.rotation.x=Math.PI/2;group.add(tor);}
      moving.push(t=>{group.rotation.y=t*.08;});
    } else {
      sphere(.48);
      const stream=new THREE.Mesh(new THREE.TorusGeometry(2.2,.055,8,100),new THREE.MeshBasicMaterial({color:lab.color,transparent:true,opacity:.55}));stream.rotation.y=Math.PI/2;group.add(stream);
      moving.push(t=>{stream.rotation.z=t*.25;});
    }

    let yaw=0,pitch=.38,drag=false,px=0,py=0,elapsed=0,last=performance.now(),frame=0;
    const down=(e:PointerEvent)=>{drag=true;px=e.clientX;py=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);};
    const move=(e:PointerEvent)=>{if(!drag)return;yaw+=(e.clientX-px)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-py)*.004,-.8,1.2);px=e.clientX;py=e.clientY;};
    const up=()=>{drag=false;};
    const wheel=(e:WheelEvent)=>{camera.position.multiplyScalar(e.deltaY>0?1.08:.92);camera.position.clampLength(7,26);};
    renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointerup",up);renderer.domElement.addEventListener("pointercancel",up);renderer.domElement.addEventListener("wheel",wheel,{passive:true});
    const resize=new ResizeObserver(()=>{const w=Math.max(1,root.clientWidth);camera.aspect=w/470;camera.updateProjectionMatrix();renderer.setSize(w,470);});resize.observe(root);
    const animate=()=>{frame=requestAnimationFrame(animate);const now=performance.now();const dt=Math.min((now-last)/1000,.05);last=now;if(state.current.running)elapsed+=dt;const t=elapsed;
      for(let i=0;i<count;i++){const s=seeds[i];const a=s.a+t*s.s*.18;const r=s.r*(lab.mode==="shell"?1+state.current.progress*.5:1);positions[i*3]=Math.cos(a)*r;positions[i*3+1]=s.h+Math.sin(a*.7+t*.3)*.16;positions[i*3+2]=Math.sin(a)*r;}
      geo.attributes.position.needsUpdate=true;moving.forEach(fn=>fn(t));group.rotation.y=yaw;group.rotation.x=pitch;renderer.render(scene,camera);};
    animate();
    return()=>{cancelAnimationFrame(frame);resize.disconnect();renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);renderer.domElement.removeEventListener("wheel",wheel);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();};
  }, [lab.id]);
  return <div ref={host} className="relative overflow-hidden rounded-lg border border-white/10 bg-[#030711]" style={{height:470}}><div className="pointer-events-none absolute left-3 top-3 z-10 rounded-full border border-cyan-200/20 bg-slate-950/70 px-3 py-1.5 text-[10px] font-mono tracking-widest text-cyan-100">3D · LIVE MODEL</div><div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded bg-slate-950/70 px-2 py-1 text-[10px] text-slate-300">Перетаскивайте · колесо — масштаб</div></div>;
}

const GROUPS: Group[] = ["Гравитация","Плазма и излучение","Галактики","Жизненный цикл звёзд","Нейтронные звёзды"];

export function ExtendedLabsPage() {
  const [group,setGroup]=useState<Group>(GROUPS[0]);
  const [selected,setSelected]=useState(LABS[0].id);
  const [intensity,setIntensity]=useState(1);
  const [progress,setProgress]=useState(.35);
  const [running,setRunning]=useState(true);\n  useEffect(()=>{if(!running)return;const id=window.setInterval(()=>setProgress(v=>v>=1?0:Math.min(1,v+0.006)),80);return()=>window.clearInterval(id);},[running]);
  const lab=useMemo(()=>LABS.find(x=>x.id===selected)??LABS[0],[selected]);
  const entries=LABS.filter(x=>x.group===group);
  useEffect(()=>{setSelected(entries[0].id);},[group]);
  return <div className="space-y-6 p-4 sm:p-8 lg:p-10">
    <PageHeader index="25" title="Расширенная астрофизическая лаборатория" kicker="Пять направлений · 25 новых экспериментов">Дополнительные эксперименты к существующим лабораториям. Выбирайте явление, меняйте параметры и наблюдайте качественную интерактивную 3D-модель. Это наглядные модели, а не полноценные численные расчёты гидродинамики или общей теории относительности.</PageHeader>
    <div className="flex flex-wrap gap-2">{GROUPS.map(g=><button key={g} type="button" onClick={()=>{setGroup(g);setSelected(LABS.find(x=>x.group===g)!.id);}} className={`rounded-md border px-3 py-2 text-xs transition-colors ${group===g?"border-cyan-300/40 bg-cyan-300/10 text-cyan-100":"border-glass-border text-muted-foreground hover:bg-accent"}`}>{g}</button>)}</div>
    <div className="grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)]">
      <Panel title={group}>
        <div className="max-h-[610px] space-y-1 overflow-y-auto pr-1">{entries.map((item,i)=><button key={item.id} type="button" onClick={()=>setSelected(item.id)} className={`w-full rounded-md border px-3 py-3 text-left transition-colors ${selected===item.id?"border-primary/40 bg-primary/10 text-foreground":"border-transparent text-muted-foreground hover:bg-accent/70"}`}><span className="mr-2 font-mono text-[10px] opacity-50">0{i+1}</span><span className="text-sm">{item.title}</span></button>)}</div>
      </Panel>
      <div className="space-y-4">
        <Panel title={lab.title}>
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{lab.summary}</p>
          <Scene key={lab.id} lab={lab} intensity={intensity} progress={progress} running={running}/>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2"><button type="button" onClick={()=>setRunning(v=>!v)} className="rounded-md border border-primary/30 px-3 py-2 text-xs text-primary hover:bg-primary/10">{running?"Пауза":"Продолжить"}</button><button type="button" onClick={()=>{setProgress(0);setIntensity(1);setRunning(false);}} className="rounded-md border border-glass-border px-3 py-2 text-xs text-muted-foreground hover:bg-accent">Сбросить</button></div><span className="font-mono text-xs text-muted-foreground">Время модели: {(progress*100).toFixed(0)}%</span></div>
        </Panel>
        <Panel title="Параметры эксперимента"><div className="space-y-5"><SliderField id="extended-intensity" label="Интенсивность визуального эффекта" value={intensity} min={.3} max={2.5} step={.05} displayValue={intensity.toFixed(2)+"×"} onChange={setIntensity}/><SliderField id="extended-progress" label="Стадия процесса" value={progress} min={0} max={1} step={.01} displayValue={(progress*100).toFixed(0)+"%"} onChange={setProgress}/></div></Panel>
        <div className="grid gap-3 sm:grid-cols-2"><ValueCard label="Направление" value={group} note="Раздел лаборатории."/><ValueCard label="Положение процесса" value={(progress*100).toFixed(0)} unit="%" note="Условная стадия визуальной модели."/></div>
        <ExperimentGuide title="Физический механизм" reference="Понаблюдайте за геометрией процесса, затем измените интенсивность и стадию." observe={lab.summary} mechanism={lab.mechanism} limits="Визуальная 3D-модель предназначена для изучения качественной геометрии и динамики. Она не заменяет численное моделирование с реальными начальными условиями."/>
        <Panel title="Формула и физический смысл"><div className="font-mono text-lg text-primary">{lab.formula}</div><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{lab.mechanism}</p></Panel>
      </div>
    </div>
    <Panel title="Все 25 дополнений"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{LABS.map((item,i)=><button type="button" key={item.id} onClick={()=>{setGroup(item.group);setSelected(item.id);}} className="rounded-md border border-glass-border p-3 text-left hover:border-primary/30 hover:bg-accent/40"><div className="text-[10px] uppercase tracking-wider text-primary">{item.group}</div><div className="mt-1 text-sm">{String(i+1).padStart(2,"0")} · {item.title}</div></button>)}</div></Panel>
  </div>;
}
