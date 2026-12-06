import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { PageHeader, Panel } from "@/components/lab/PageHeader";
import { ExperimentGuide } from "@/components/lab/ExperimentGuide";
import { SliderField } from "@/components/lab/ExperimentUI";

type Group = "Гравитация" | "Плазма и излучение" | "Галактики" | "Жизненный цикл звёзд" | "Нейтронные звёзды";
type LabParameter = { key: string; label: string; min: number; max: number; step: number; value: number; unit: string; hint: string };
const PARAMS: Record<string, LabParameter[]> = {
  resonance:[{key:"mass",label:"Масса центральной звезды",min:0.5,max:3,step:.1,value:1,unit:"M☉",hint:"Меняет гравитационный параметр и скорость обращения."},{key:"distance",label:"Радиус внутренней орбиты",min:1.4,max:2.8,step:.05,value:2.15,unit:"усл. ед.",hint:"Меняет размер орбиты; внешний радиус сохраняет резонанс 2:1."}],
  trojans:[{key:"mass",label:"Масса центрального тела",min:.5,max:3,step:.1,value:1,unit:"M☉",hint:"Определяет орбитальную скорость."},{key:"distance",label:"Радиус орбиты",min:2.2,max:4.2,step:.1,value:3.3,unit:"усл. ед.",hint:"Точки L4 и L5 остаются на ±60° от планеты."}],
  slingshot:[{key:"mass",label:"Масса планеты",min:.2,max:4,step:.1,value:1,unit:"M♃",hint:"Меняет силу гравитационного отклонения."},{key:"speed",label:"Скорость аппарата",min:.5,max:2.5,step:.1,value:1,unit:"усл. ед.",hint:"Меняет скорость движения по траектории."}],
  roche:[{key:"mass",label:"Отношение масс компонентов",min:.2,max:5,step:.1,value:1,unit:"q",hint:"Меняет форму долей Роша."},{key:"distance",label:"Расстояние между звёздами",min:2,max:4,step:.1,value:3,unit:"усл. ед.",hint:"Меняет масштаб двойной системы."}],
  tidal:[{key:"mass",label:"Масса чёрной дыры",min:.5,max:5,step:.1,value:2,unit:"10⁶ M☉",hint:"Усиливает приливное ускорение."},{key:"distance",label:"Расстояние до центра",min:.7,max:2,step:.05,value:1.2,unit:"усл. ед.",hint:"При сближении приливное растяжение растёт как r⁻³."}],
  reconnection:[{key:"field",label:"Напряжённость магнитного поля",min:.3,max:3,step:.1,value:1,unit:"B₀",hint:"Более сильное поле запасает больше магнитной энергии."},{key:"speed",label:"Скорость истечения плазмы",min:.3,max:2.5,step:.1,value:1,unit:"vₐ",hint:"Меняет скорость плазменных струй."}],
  kelvin:[{key:"speed",label:"Разность скоростей потоков",min:.2,max:2.5,step:.1,value:1,unit:"Δv",hint:"Определяет темп роста сдвиговой неустойчивости."},{key:"density",label:"Контраст плотностей",min:.3,max:3,step:.1,value:1,unit:"ρ₁/ρ₂",hint:"Меняет асимметрию двух слоёв."}],
  rayleigh:[{key:"density",label:"Контраст плотностей",min:.2,max:3,step:.1,value:1,unit:"A",hint:"Меняет число Атвуда и рост пальцев Рэлея—Тейлора."},{key:"speed",label:"Ускорение границы",min:.3,max:2.5,step:.1,value:1,unit:"g",hint:"Большее ускорение быстрее усиливает неустойчивость."}],
  mri:[{key:"mass",label:"Масса центрального объекта",min:.5,max:3,step:.1,value:1,unit:"M☉",hint:"Меняет кеплеровскую скорость вращения."},{key:"field",label:"Напряжённость магнитного поля",min:.2,max:2.5,step:.1,value:1,unit:"B₀",hint:"Меняет магнитное сцепление соседних колец."},{key:"accretion",label:"Темп аккреции",min:.2,max:2.5,step:.1,value:1,unit:"Ṁ₀",hint:"Меняет радиальный перенос вещества."}],
  shock:[{key:"speed",label:"Скорость ударной волны",min:.3,max:2.5,step:.1,value:1,unit:"v₀",hint:"Меняет радиус фронта за одинаковое время."},{key:"density",label:"Плотность межзвёздного газа",min:.2,max:3,step:.1,value:1,unit:"ρ₀",hint:"Меняет сжатие и концентрацию газа за фронтом."}],
  densitywaves:[{key:"mass",label:"Масса галактики",min:.4,max:3,step:.1,value:1,unit:"M₀",hint:"Меняет скорость обращения звёзд вокруг центра."},{key:"rotation",label:"Скорость вращения диска",min:.3,max:2,step:.1,value:1,unit:"Ω₀",hint:"Меняет скорость прохождения звёзд через рукава."}],
  bar:[{key:"mass",label:"Масса галактического центра",min:.4,max:3,step:.1,value:1,unit:"M₀",hint:"Меняет частоту орбитального движения."},{key:"rotation",label:"Скорость вращения перемычки",min:.3,max:2,step:.1,value:1,unit:"Ωₚ",hint:"Меняет скорость поворота бара."}],
  streams:[{key:"mass",label:"Масса галактики",min:.4,max:3,step:.1,value:1,unit:"M₀",hint:"Меняет приливное поле и вытягивание потока."},{key:"speed",label:"Орбитальная скорость скопления",min:.3,max:2,step:.1,value:1,unit:"v₀",hint:"Меняет движение скопления по галактической орбите."}],
  warp:[{key:"mass",label:"Масса галактического диска",min:.4,max:3,step:.1,value:1,unit:"M₀",hint:"Меняет характер вращения диска."},{key:"strength",label:"Внешний приливный момент",min:0,max:2.5,step:.1,value:1,unit:"τ",hint:"Меняет амплитуду изгиба внешних областей."}],
  differential:[{key:"mass",label:"Масса центральной области",min:.3,max:3,step:.1,value:1,unit:"M₀",hint:"Меняет кеплеровскую зависимость угловой скорости."},{key:"rotation",label:"Нормировка скорости вращения",min:.3,max:2,step:.1,value:1,unit:"Ω₀",hint:"Меняет общий темп дифференциального вращения."}],
  protostar:[{key:"mass",label:"Масса протозвезды",min:.2,max:3,step:.1,value:1,unit:"M☉",hint:"Усиливает гравитационное сжатие."},{key:"accretion",label:"Темп аккреции",min:.2,max:2.5,step:.1,value:1,unit:"Ṁ₀",hint:"Меняет скорость поступления вещества из диска."}],
  convection:[{key:"temperature",label:"Температурный контраст",min:.3,max:2.5,step:.1,value:1,unit:"ΔT",hint:"Меняет выраженность горячих и холодных ячеек."},{key:"rotation",label:"Скорость вращения звезды",min:.1,max:2,step:.1,value:1,unit:"Ω₀",hint:"Меняет перенос ячеек вращением поверхности."}],
  planetary:[{key:"speed",label:"Скорость расширения оболочки",min:.3,max:2.5,step:.1,value:1,unit:"vₑⱼ",hint:"Меняет размер выброшенной оболочки за одинаковое время."},{key:"density",label:"Плотность оболочки",min:.2,max:2.5,step:.1,value:1,unit:"ρ₀",hint:"Меняет концентрацию видимого газа."}],
  crystal:[{key:"temperature",label:"Температура недр",min:.2,max:2,step:.1,value:1,unit:"T₀",hint:"При охлаждении параметр кристаллизации Γ возрастает."},{key:"density",label:"Плотность вещества",min:.5,max:2.5,step:.1,value:1,unit:"ρ₀",hint:"Более высокая плотность способствует кристаллизации."}],
  wind:[{key:"mass",label:"Масса звезды",min:.4,max:3,step:.1,value:1,unit:"M☉",hint:"Меняет гравитационное удержание вещества."},{key:"speed",label:"Скорость звёздного ветра",min:.3,max:2.5,step:.1,value:1,unit:"v∞",hint:"Меняет скорость расширения потока."}],
  starquake:[{key:"field",label:"Напряжённость магнитного поля",min:.3,max:3,step:.1,value:1,unit:"B₀",hint:"Меняет запас магнитного напряжения коры."},{key:"strength",label:"Накопленное напряжение коры",min:.2,max:2.5,step:.1,value:1,unit:"σ",hint:"Меняет выраженность деформации при срыве."}],
  glitch:[{key:"rotation",label:"Начальная частота вращения",min:.3,max:2.5,step:.1,value:1,unit:"Ω₀",hint:"Меняет частоту вращения до и после глитча."},{key:"strength",label:"Величина скачка частоты",min:.1,max:2,step:.1,value:1,unit:"ΔΩ",hint:"Усиливает относительный скачок при передаче углового момента."}],
  hotspots:[{key:"rotation",label:"Период вращения",min:.3,max:2.5,step:.1,value:1,unit:"P₀⁻¹",hint:"Меняет скорость прохождения горячих полюсов."},{key:"inclination",label:"Наклон магнитной оси",min:5,max:85,step:5,value:35,unit:"°",hint:"Меняет геометрию магнитных полюсов относительно оси вращения."}],
  cooling:[{key:"temperature",label:"Начальная температура",min:.3,max:2.5,step:.1,value:1,unit:"T₀",hint:"Меняет начальную тепловую яркость и темп охлаждения."},{key:"mass",label:"Масса нейтронной звезды",min:.8,max:2.2,step:.1,value:1.4,unit:"M☉",hint:"Меняет тепловую инерцию модели."}],
  interior:[{key:"mass",label:"Масса нейтронной звезды",min:.8,max:2.2,step:.1,value:1.4,unit:"M☉",hint:"Меняет компактность при фиксированном масштабе радиуса."},{key:"density",label:"Центральная плотность",min:.5,max:2.5,step:.1,value:1,unit:"ρ₀",hint:"Меняет контраст плотности между ядром и корой."}]
};

type Lab = { id: string; group: Group; title: string; summary: string; mechanism: string; formula: string; color: number; mode: "orbit" | "field" | "spiral" | "star" | "shell" | "flow" | "disk" | "layers"; };

const LABS: Lab[] = [
  { id:"resonance", group:"Гравитация", title:"Орбитальный резонанс", summary:"Два тела обращаются вокруг центральной массы и периодически сближаются в повторяющихся конфигурациях.", mechanism:"Резонанс возникает, когда периоды обращения соотносятся как небольшие целые числа. Повторяющиеся гравитационные возмущения могут усиливать или ограничивать изменения орбит.", formula:"T₁ / T₂ = p / q", color:0x67d9ff, mode:"orbit" },
  { id:"trojans", group:"Гравитация", title:"Троянские астероиды", summary:"Малые тела движутся возле точек L4 и L5 системы двух массивных объектов.", mechanism:"В системе отсчёта, вращающейся вместе с двумя большими телами, области L4 и L5 находятся примерно на 60° впереди и позади меньшего тела.", formula:"L₄, L₅: ±60°", color:0xffc36b, mode:"orbit" },
  { id:"slingshot", group:"Гравитация", title:"Гравитационный манёвр", summary:"Аппарат проходит рядом с движущейся планетой и меняет скорость относительно звезды.", mechanism:"В системе планеты скорость аппарата до и после пролёта примерно одинакова по модулю, но меняет направление. В системе звезды аппарат может получить или потерять энергию.", formula:"Δv⃗ = v⃗после − v⃗до", color:0x67d9ff, mode:"orbit" },
  { id:"roche", group:"Гравитация", title:"Полости Роша", summary:"Две звезды формируют общую гравитационную конфигурацию; вещество может перетекать через внутреннюю точку Лагранжа.", mechanism:"Полость Роша — область, где вещество связано с компонентом двойной системы во вращающейся системе отсчёта.", formula:"Rᴸ / a = f(q)", color:0xffa66b, mode:"disk" },
  { id:"tidal", group:"Гравитация", title:"Приливное разрушение звезды", summary:"Разность гравитационного ускорения растягивает звезду и формирует длинный поток вещества.", mechanism:"Приливное поле сильнее действует на ближнюю сторону объекта. Если приливные силы превосходят его собственную гравитацию и прочность, звезда разрушается.", formula:"Δa ≈ 2GML / r³", color:0xff8a65, mode:"flow" },

  { id:"reconnection", group:"Плазма и излучение", title:"Магнитное пересоединение", summary:"Противоположно направленные магнитные поля перестраиваются, высвобождая энергию в плазме.", mechanism:"Два магнитных поля направлены навстречу друг другу. В тонкой области их линии перестраиваются, а высвободившаяся энергия нагревает плазму и разгоняет частицы в противоположные стороны.", formula:"∂B⃗ / ∂t = −∇ × E⃗", color:0x6de5ff, mode:"field" },
  { id:"kelvin", group:"Плазма и излучение", title:"Неустойчивость Кельвина — Гельмгольца", summary:"На границе двух потоков с разными скоростями вырастают вихри.", mechanism:"Два слоя плазмы движутся с разными скоростями. На границе появляются волны, которые растут и закручиваются в вихри — как завихрения между быстрым и медленным потоками.", formula:"Δv = v₁ − v₂", color:0x79caff, mode:"flow" },
  { id:"rayleigh", group:"Плазма и излучение", title:"Неустойчивость Рэлея — Тейлора", summary:"На границе ускоряемых сред образуются пальцеобразные структуры и облака.", mechanism:"Лёгкий газ ускоряется и проталкивает более плотный газ. Граница становится неровной, а плотный газ вытягивается длинными пальцами в лёгкую среду.", formula:"γ² ≈ Akg", color:0xffa36b, mode:"flow" },
  { id:"mri", group:"Плазма и излучение", title:"Турбулентность аккреционного диска", summary:"Магнитные возмущения создают турбулентность и помогают переносить угловой момент.", mechanism:"Внутренняя часть диска вращается быстрее внешней. Магнитное поле связывает соседние участки: возмущения растут, переносят угловой момент наружу и помогают газу постепенно двигаться к центру.", formula:"dΩ / dR < 0", color:0xffc06b, mode:"disk" },
  { id:"shock", group:"Плазма и излучение", title:"Ударная волна в межзвёздном газе", summary:"Фронт сжатия распространяется через газовое облако, нагревая и уплотняя вещество.", mechanism:"Быстрое возмущение не даёт газу раздвинуться плавно. Возникает тонкий фронт: за ним газ сжат и нагрет, а сам фронт распространяется в окружающее облако.", formula:"M = v / cₛ > 1", color:0xff8c63, mode:"shell" },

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

function Scene({ lab, progress, parameters }: { lab: Lab; progress: number; parameters: Record<string, number> }) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ progress, showLines });
  state.current = { progress, showLines, parameters };

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    const low = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ||
      (navigator.hardwareConcurrency ?? 8) <= 4;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: false, powerPreference: low ? "low-power" : "high-performance" });
    } catch { root.dataset.webgl = "unavailable"; return; }
    root.dataset.webgl = "ready";
    renderer.setPixelRatio(Math.min(low ? 1 : 2, window.devicePixelRatio || 1));
    renderer.setSize(root.clientWidth, 500);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    root.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02050b);
    scene.fog = new THREE.FogExp2(0x02050b, 0.012);
    const camera = new THREE.PerspectiveCamera(38, Math.max(1, root.clientWidth) / 500, 0.1, 240);
    const target = new THREE.Vector3();
    scene.add(new THREE.HemisphereLight(0xb7d8ff, 0x080b16, 1.05));
    const key = new THREE.DirectionalLight(0xe5f2ff, 2.4);
    key.position.set(5, 8, 6);
    scene.add(key);
    const fill = new THREE.PointLight(lab.color, 8, 28, 2);
    fill.position.set(-4, 2, -3);
    scene.add(fill);
    scene.add(new THREE.AmbientLight(0x34445f, 0.45));

    const group = new THREE.Group(); scene.add(group);
    // Procedural photosphere: multi-scale granulation and darker magnetic regions.
    // Generated locally as a texture (no external assets or network dependency).
    const texCanvas = document.createElement("canvas");
    texCanvas.width = low ? 256 : 1024;
    texCanvas.height = low ? 128 : 512;
    const texCtx = texCanvas.getContext("2d");
    if (texCtx) {
      const image = texCtx.createImageData(texCanvas.width, texCanvas.height);
      for (let y = 0; y < texCanvas.height; y++) {
        for (let x = 0; x < texCanvas.width; x++) {
          const u = x / texCanvas.width, v = y / texCanvas.height;
          const granulation = Math.sin(u * 190 + Math.sin(v * 83) * 2.1) * Math.cos(v * 148 + Math.sin(u * 71) * 1.7);
          const meso = Math.sin(u * 39 + v * 17) * Math.cos(v * 31 - u * 23);
          const spot = Math.pow(Math.max(0, Math.sin(u * 17 + Math.cos(v * 11) * 2.4) * Math.cos(v * 13 + u * 9)), 18);
          const n = THREE.MathUtils.clamp(0.53 + granulation * 0.13 + meso * 0.12 - spot * 0.34, 0.08, 1);
          const k = (y * texCanvas.width + x) * 4;
          image.data[k] = Math.round(155 + 100 * n);
          image.data[k + 1] = Math.round(34 + 176 * n);
          image.data[k + 2] = Math.round(8 + 86 * n);
          image.data[k + 3] = 255;
        }
      }
      texCtx.putImageData(image, 0, 0);
    }
    const photosphere = new THREE.CanvasTexture(texCanvas);
    photosphere.colorSpace = THREE.SRGBColorSpace;
    photosphere.wrapS = THREE.RepeatWrapping;
    photosphere.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const coreMat = new THREE.MeshPhysicalMaterial({ color: lab.color, emissive: lab.color, emissiveIntensity: 0.16, roughness: 0.42, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.28 });
    const hotMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: photosphere, emissive: 0xffa34d, emissiveMap: photosphere, emissiveIntensity: 0.42, roughness: 0.48, metalness: 0, clearcoat: 0.08 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.22, metalness: 0.2 });
    const lineMat = new THREE.LineBasicMaterial({ color: lab.color, transparent: true, opacity: 0.42 });
    const pointMat = new THREE.PointsMaterial({ color: lab.color, size: low ? 0.028 : 0.038, transparent: true, opacity: 0.78, sizeAttenuation: true, depthWrite: false });
    const sphere = (r: number, mat: THREE.Material = coreMat, seg = low ? 32 : 64) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(16, Math.floor(seg * 0.66))), mat);
      group.add(m); return m;
    };
    const line = (pts: THREE.Vector3[], mat: THREE.Material = lineMat) => {
      const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat); group.add(m); modelLines.push(m); return m;
    };
    const ring = (r: number, tube = 0.018, color = lab.color, opacity = 0.35) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, low ? 72 : 144), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      m.rotation.x = Math.PI / 2; group.add(m); return m;
    };
    const pointCloud = (count: number, material = pointMat) => {
      const pos = new Float32Array(count * 3);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const obj = new THREE.Points(geo, material); group.add(obj);
      return { pos, geo, obj };
    };
    const path = (fn: (u: number) => THREE.Vector3, n = 240) => line(Array.from({ length: n }, (_, i) => fn(i / (n - 1))));
    const moving: Array<(t: number, p: number) => void> = [];
    const modelLines: THREE.Object3D[] = [];
    const count = low ? 1100 : 3400;
    const stars = pointCloud(low ? 500 : 1300, new THREE.PointsMaterial({ color: 0x9eb8d6, size: 0.018, transparent: true, opacity: 0.62, depthWrite: false }));
    for (let i = 0; i < stars.pos.length / 3; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 24 + Math.random() * 48, q = Math.sqrt(1 - u * u);
      stars.pos[i * 3] = Math.cos(a) * q * r; stars.pos[i * 3 + 1] = u * r; stars.pos[i * 3 + 2] = Math.sin(a) * q * r;
    }
    stars.geo.attributes.position.needsUpdate = true;
    // The starfield is background-only: it must not affect the framing or rotate with the experiment.
    stars.obj.removeFromParent();
    scene.add(stars.obj);

    const id = lab.id;
    const pv = (key: string, fallback: number) => state.current.parameters[key] ?? fallback;
    if (id === "resonance") {
      sphere(0.72, hotMat); ring(2.15, 0.012, 0x6c9dce, 0.22); ring(3.45, 0.012, 0x6c9dce, 0.22);
      const a = sphere(0.19), b = sphere(0.25, hotMat);
      moving.push(t => { const r=pv("distance",2.15), mass=pv("mass",1), q=t*.42*Math.sqrt(mass); a.position.set(Math.cos(q*2)*r,0,Math.sin(q*2)*r); const outer=r*Math.pow(2,2/3); b.position.set(Math.cos(q)*outer,0,Math.sin(q)*outer); });
    } else if (id === "trojans") {
      sphere(0.68, hotMat); const planet = sphere(0.24); planet.position.x = 3.3; ring(3.3, 0.012, 0x6c9dce, 0.28);
      const l4 = sphere(0.075, new THREE.MeshBasicMaterial({ color: 0xffd17a })), l5 = sphere(0.075, new THREE.MeshBasicMaterial({ color: 0xffd17a }));
      moving.push(t => { const a=t*0.28; planet.position.set(3.3*Math.cos(a),0,3.3*Math.sin(a)); l4.position.set(3.3*Math.cos(a+Math.PI/3),0,3.3*Math.sin(a+Math.PI/3)); l5.position.set(3.3*Math.cos(a-Math.PI/3),0,3.3*Math.sin(a-Math.PI/3)); });
    } else if (id === "slingshot") {
      sphere(0.9, hotMat); ring(2.5,0.012,0x6c9dce,0.2);
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-5,0,2.1),new THREE.Vector3(-2.5,0,2.7),new THREE.Vector3(-0.9,0,1.1),new THREE.Vector3(0.1,0,-0.85),new THREE.Vector3(2.3,0,-2.5),new THREE.Vector3(5,0,-2.9)]);
      line(curve.getPoints(220),new THREE.LineBasicMaterial({color:0xffd18a,transparent:true,opacity:0.65}));
      const craft=sphere(0.085,new THREE.MeshBasicMaterial({color:0xffffff}));
      moving.push((t,p)=>{const phase=(p*pv("speed",1))%1,point=curve.getPoint(THREE.MathUtils.smoothstep(phase,0,1));point.x+=.28*(pv("mass",1)-1)*Math.exp(-Math.pow((phase-.5)*5,2));point.y+=.12*(pv("mass",1)-1);craft.position.copy(point);});
    } else if (id === "roche") {
      const a=sphere(0.78,hotMat),b=sphere(0.55); ring(2.0,0.012,0x668bb5,0.22);
      const rocheGeometry=(stretch:number)=>{const g=new THREE.SphereGeometry(1,72,48);const pos=g.attributes.position as THREE.BufferAttribute;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),toward=(x+1)*.5;const lobe=1+stretch*toward;pos.setXYZ(i,x*1.22*lobe,y*.78*(1-.08*toward),z*.78*(1-.08*toward));}g.computeVertexNormals();return g;};
      const lobeA=new THREE.Mesh(rocheGeometry(.18*pv("mass",1)/Math.max(.2,pv("mass",1)+1)),new THREE.MeshPhysicalMaterial({color:0x7fc9ff,transparent:true,opacity:.12,roughness:.7,metalness:0,side:THREE.DoubleSide,depthWrite:false}));group.add(lobeA);
      const lobeB=new THREE.Mesh(rocheGeometry(-.18*pv("mass",1)/Math.max(.2,pv("mass",1)+1)),new THREE.MeshPhysicalMaterial({color:0xffc18b,transparent:true,opacity:.12,roughness:.7,metalness:0,side:THREE.DoubleSide,depthWrite:false}));lobeB.rotation.y=Math.PI;group.add(lobeB);
      const stream=pointCloud(low?240:650,new THREE.PointsMaterial({color:0xffc28b,size:0.045,transparent:true,opacity:0.85,depthWrite:false}));
      moving.push(t=>{const q=t*.34*Math.sqrt(pv("mass",1)),sep=pv("distance",3)/3;a.position.set(-.675*sep*Math.cos(q),0,-.675*sep*Math.sin(q));b.position.set(.675*sep*Math.cos(q),0,.675*sep*Math.sin(q));lobeA.position.copy(a.position);lobeB.position.copy(b.position);for(let i=0;i<stream.pos.length/3;i++){const u=(i/(stream.pos.length/3)+t*.08)%1;stream.pos[i*3]=-0.55+u*1.3;stream.pos[i*3+1]=0.08*Math.sin(u*18+t);stream.pos[i*3+2]=0.08*Math.cos(u*14+t)*Math.sin(Math.PI*u);}stream.geo.attributes.position.needsUpdate=true;});
    } else if (id === "tidal") {
      const bh=sphere(.78,darkMat),star=sphere(.62,hotMat);
      const disk=ring(1.15,.075,0xff9b62,.58);disk.scale.set(1.45,.42,1.45);
      const innerDisk=ring(1.38,.035,0xffd2a0,.34);innerDisk.scale.set(1.55,.34,1.55);
      const debris=pointCloud(low?1300:3600,new THREE.PointsMaterial({color:0xffb77b,size:low?.025:.034,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));
      moving.push((t,p)=>{const q=THREE.MathUtils.smoothstep(p,0.05,0.95),tidal=pv("mass",2)/Math.pow(pv("distance",1.2),3);star.position.set(4.2-2.4*q,0,0);star.scale.set(1+q*.35*tidal,1-q*.48*Math.min(1.5,tidal),1-q*.35*tidal);disk.rotation.z=t*.08;innerDisk.rotation.z=-t*.11;for(let i=0;i<debris.pos.length/3;i++){const u=i/(debris.pos.length/3),age=THREE.MathUtils.clamp(u-q*.12,0,1),tail=1.05+age*5.4;debris.pos[i*3]=tail;debris.pos[i*3+1]=Math.sin(u*25+t*.18)*(.08+age*.38);debris.pos[i*3+2]=Math.cos(u*19+t*.13)*(.08+age*.3);}debris.geo.attributes.position.needsUpdate=true;});
    } else if (id === "reconnection") {
      // Antiparallel field lines form two magnetic lobes and an X-type current sheet.
      for(let k=0;k<14;k++){
        const side=k%2?1:-1, h=.28+Math.floor(k/2)*.16;
        path(u=>{const x=(u-.5)*8, bend=1.05*Math.exp(-x*x/5);return new THREE.Vector3(x,side*(h+bend),((k-6.5)*.075));},180);
      }
      const sheet=new THREE.Mesh(new THREE.PlaneGeometry(7.5,.72),new THREE.MeshBasicMaterial({color:0x78cfff,transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}));
      sheet.rotation.x=-Math.PI/2;group.add(sheet);
      const jets=pointCloud(low?700:1900,new THREE.PointsMaterial({color:0xc5edff,size:low?.026:.034,transparent:true,opacity:.78,depthWrite:false,blending:THREE.AdditiveBlending}));
      moving.push(t=>{for(let i=0;i<jets.pos.length/3;i++){const u=(i/(jets.pos.length/3)+t*.09*pv("speed",1))%1,side=i%2?1:-1,age=u;const r=.18+age*3.8*pv("field",1);jets.pos[i*3]=side*(.08+age*.48);jets.pos[i*3+1]=side*r;jets.pos[i*3+2]=Math.sin(i*.17+t*1.4)*(.04+age*.16);}jets.geo.attributes.position.needsUpdate=true;});
    } else if (id === "kelvin") {
      const upper=pointCloud(low?700:1800,new THREE.PointsMaterial({color:0x8bdcff,size:low?.025:.034,transparent:true,opacity:.76,depthWrite:false}));
      const lower=pointCloud(low?700:1800,new THREE.PointsMaterial({color:0xffb879,size:low?.025:.034,transparent:true,opacity:.76,depthWrite:false}));
      moving.push(t=>{for(let i=0;i<upper.pos.length/3;i++){
        const x=((i%60)/59)*8-4,z=((Math.floor(i/60)%30)/29)*3.4-1.7,phase=1.25*x-.78*t*pv("speed",1)+.55*z;
        const roll=Math.sin(phase),vortex=Math.cos(phase);
        upper.pos[i*3]=x+.12*vortex;upper.pos[i*3+1]=.34+.34*roll/Math.sqrt(pv("density",1));upper.pos[i*3+2]=z+.18*Math.sin(phase*1.8);
        lower.pos[i*3]=x-.12*vortex;lower.pos[i*3+1]=-.34+.34*roll*Math.sqrt(pv("density",1));lower.pos[i*3+2]=z-.18*Math.sin(phase*1.8);
      }upper.geo.attributes.position.needsUpdate=true;lower.geo.attributes.position.needsUpdate=true;});
    } else if (id === "rayleigh") {
      const base=pointCloud(low?900:2500,new THREE.PointsMaterial({color:0xffb477,size:low?.026:.034,transparent:true,opacity:.78,depthWrite:false}));
      moving.push((t,p)=>{const amp=.18+1.5*THREE.MathUtils.smoothstep(p,.08,.9)*pv("density",1)*Math.sqrt(pv("speed",1));for(let i=0;i<base.pos.length/3;i++){
        const finger=i%7,layer=Math.floor(i/7),v=(layer%50)/49,jitter=Math.sin(i*12.9898)*.11,center=(finger-3)*1.08;
        const height=v*amp,spread=.12+.22*v,dx=(Math.sin(i*78.23)*spread)+jitter;
        base.pos[i*3]=center+dx;base.pos[i*3+1]=-.3+height;base.pos[i*3+2]=Math.cos(i*31.7)*spread;
      }base.geo.attributes.position.needsUpdate=true;});
    } else if (id === "mri") {
      const disk=pointCloud(low?850:2200,new THREE.PointsMaterial({color:0xffc28a,size:0.05,transparent:true,opacity:0.88,depthWrite:false}));
      for(let i=0;i<9;i++)ring(1.1+i*.38,.012,0x6886a9,.16);
      moving.push(t=>{for(let i=0;i<disk.pos.length/3;i++){const r=(1.15+(i%80)/80*3.2)*(1-.08*pv("accretion",1)*Math.min(1,Math.abs(Math.sin(t*.25)))),a=i*2.399+t*.9*Math.sqrt(pv("mass",1))/Math.pow(r,1.35)*pv("field",1);disk.pos[i*3]=Math.cos(a)*r;disk.pos[i*3+1]=Math.sin(i*.31+t*1.2)*.055;disk.pos[i*3+2]=Math.sin(a)*r;}disk.geo.attributes.position.needsUpdate=true;});
    } else if (id === "shock") {
      sphere(.22,hotMat);
      const front=new THREE.Mesh(new THREE.SphereGeometry(1,low?48:96,low?32:64),new THREE.MeshPhysicalMaterial({color:0xffa66e,roughness:.62,metalness:0,transparent:true,opacity:.075,side:THREE.BackSide,depthWrite:false}));
      group.add(front);
      const gas=pointCloud(low?1100:3200,new THREE.PointsMaterial({color:0xa9c9e4,size:low?.022:.03,transparent:true,opacity:.68,depthWrite:false}));
      const dirs:Array<THREE.Vector3>=[];
      for(let i=0;i<gas.pos.length/3;i++){const y=Math.random()*2-1,a=Math.random()*Math.PI*2,q=Math.sqrt(1-y*y);dirs.push(new THREE.Vector3(Math.cos(a)*q,y,Math.sin(a)*q));}
      moving.push((t,p)=>{const r=.55+3.5*THREE.MathUtils.smoothstep(p,0,1)*pv("speed",1);front.scale.setScalar(r);for(let i=0;i<gas.pos.length/3;i++){const d=dirs[i],radius=.45+((i*37)%101)/101*4.1,compressed=radius<r?radius/(1+.18*pv("density",1)):radius;gas.pos[i*3]=d.x*compressed;gas.pos[i*3+1]=d.y*compressed;gas.pos[i*3+2]=d.z*compressed;}gas.geo.attributes.position.needsUpdate=true;});
    } else if (id === "densitywaves") {
      const cloud=pointCloud(low?1800:5200,new THREE.PointsMaterial({color:0xc4d9f5,size:low?.022:.03,transparent:true,opacity:.82,depthWrite:false}));
      const arms=3;
      const armLines=Array.from({length:arms},(_,a)=>path(u=>{const ang=u*5.8*Math.PI+a*2*Math.PI/arms,r=.4+u*4.2;return new THREE.Vector3(Math.cos(ang)*r,0,Math.sin(ang)*r);},240));
      moving.push(t=>{for(let i=0;i<cloud.pos.length/3;i++){const u=i/(cloud.pos.length/3),r=.35+Math.sqrt(u)*4.3,omega=.72*Math.sqrt(pv("mass",1))*pv("rotation",1)/Math.pow(r,.5),a=i*2.39996+t*omega+Math.log(r)*1.5;cloud.pos[i*3]=Math.cos(a)*r;cloud.pos[i*3+1]=0;cloud.pos[i*3+2]=Math.sin(a)*r;}armLines.forEach((l,a)=>{l.rotation.y=t*.12+a*0;});cloud.geo.attributes.position.needsUpdate=true;});
    } else if (id === "differential") {
      const cloud=pointCloud(low?1800:5200,new THREE.PointsMaterial({color:0xc4d9f5,size:low?.022:.03,transparent:true,opacity:.82,depthWrite:false}));
      const initial=Array.from({length:cloud.pos.length/3},(_,i)=>({r:.35+Math.sqrt(i/(cloud.pos.length/3))*4.3,a:i*2.39996}));
      moving.push(t=>{for(let i=0;i<cloud.pos.length/3;i++){const q=initial[i],omega=.9*Math.sqrt(pv("mass",1))*pv("rotation",1)/Math.pow(q.r,1.5),a=q.a+t*omega;cloud.pos[i*3]=Math.cos(a)*q.r;cloud.pos[i*3+1]=0;cloud.pos[i*3+2]=Math.sin(a)*q.r;}cloud.geo.attributes.position.needsUpdate=true;});
    } else if (id === "bar") {
      const disk=pointCloud(low?1500:4300,new THREE.PointsMaterial({color:0xffd2a4,size:low?.022:.03,transparent:true,opacity:.82,depthWrite:false}));
      const bar=sphere(.24,hotMat);bar.scale.set(4.2,.48,.62);
      moving.push(t=>{const phi=t*.035*pv("rotation",1);for(let i=0;i<disk.pos.length/3;i++){const u=i/(disk.pos.length/3),r=.25+u*4.25,a=i*2.39996+t*.12*Math.sqrt(pv("mass",1)),elongation=1+.24*Math.cos(2*(a-phi));const x=Math.cos(a)*r*elongation,z=Math.sin(a)*r*(1-.12*Math.cos(2*(a-phi)));disk.pos[i*3]=x*Math.cos(phi)-z*Math.sin(phi);disk.pos[i*3+1]=Math.sin(a*2)*.035;disk.pos[i*3+2]=x*Math.sin(phi)+z*Math.cos(phi);}disk.geo.attributes.position.needsUpdate=true;bar.rotation.y=phi;});
    } else if (id === "streams") {
      sphere(.42,hotMat);const debris=pointCloud(low?800:2400,new THREE.PointsMaterial({color:0xb8d2f4,size:.045,transparent:true,opacity:.9,depthWrite:false}));
      moving.push(t=>{for(let i=0;i<debris.pos.length/3;i++){const u=i/(debris.pos.length/3),side=i%2?1:-1,tidal=Math.sqrt(pv("mass",1));debris.pos[i*3]=side*(.55+u*5.1*tidal*pv("speed",1));debris.pos[i*3+1]=Math.sin(u*9+t*.1)*(.08+u*.3);debris.pos[i*3+2]=Math.cos(u*7+t*.1)*(.08+u*.3);}debris.geo.attributes.position.needsUpdate=true;});
    } else if (id === "warp") {
      const disk=pointCloud(low?1300:3800,new THREE.PointsMaterial({color:0xaec8f2,size:.044,transparent:true,opacity:.9,depthWrite:false}));
      moving.push(t=>{for(let i=0;i<disk.pos.length/3;i++){const u=i/(disk.pos.length/3),r=.25+Math.sqrt(u)*4.2,a=i*2.39996+t*.22*Math.sqrt(pv("mass",1));disk.pos[i*3]=Math.cos(a)*r;disk.pos[i*3+1]=Math.pow(r/4.5,2)*.75*pv("strength",1)*Math.sin(a*.5+t*.12);disk.pos[i*3+2]=Math.sin(a)*r;}disk.geo.attributes.position.needsUpdate=true;});
    } else if (id === "protostar") {
      const proto=sphere(.55,hotMat),disk=ring(1.4,.08,0xffb77a,.45);disk.scale.set(1.8,.48,1.8);
      const cloud=pointCloud(low?1000:2800,new THREE.PointsMaterial({color:0xb8cbe0,size:.05,transparent:true,opacity:.75,depthWrite:false}));
      moving.push((t,p)=>{const collapse=1-.45*THREE.MathUtils.smoothstep(p,0,1)*pv("mass",1)/Math.max(.2,pv("accretion",1));proto.scale.setScalar(1+(1-collapse)*.55);disk.rotation.z=t*.18*pv("accretion",1);for(let i=0;i<cloud.pos.length/3;i++){const u=i/(cloud.pos.length/3),a=i*2.39996+t*.12,r=(2.2+u*3.1)*collapse;cloud.pos[i*3]=Math.cos(a)*r;cloud.pos[i*3+1]=Math.sin(a*3)*.3;cloud.pos[i*3+2]=Math.sin(a)*r;}cloud.geo.attributes.position.needsUpdate=true;});
    } else if (id === "convection") {
      const star=sphere(1.65,hotMat);
      const cells=pointCloud(low?1800:5200,new THREE.PointsMaterial({color:0xffd6a6,size:low?.022:.03,transparent:true,opacity:.56,depthWrite:false}));
      const surface=Array.from({length:cells.pos.length/3},(_,i)=>({u:(i*0.61803398875)%1,v:Math.acos(2*((i*0.754877666)%1)-1),phase:i*2.39996}));
      moving.push(t=>{star.rotation.y=t*.018;for(let i=0;i<cells.pos.length/3;i++){const q=surface[i],lat=q.v,lon=q.phase+t*(.08+.025*Math.sin(lat))*pv("rotation",1);const r=1.654+.012*Math.sin(q.phase*7+t*.7)*Math.sin(lat*9)*pv("temperature",1);cells.pos[i*3]=r*Math.sin(lat)*Math.cos(lon);cells.pos[i*3+1]=r*Math.cos(lat);cells.pos[i*3+2]=r*Math.sin(lat)*Math.sin(lon);}cells.geo.attributes.position.needsUpdate=true;});
    } else if (id === "planetary") {
      sphere(.28,new THREE.MeshBasicMaterial({color:0xf4f8ff}));
      const shell=pointCloud(low?2200:6800,new THREE.PointsMaterial({color:0x8bcfff,size:low?.024:.032,transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending}));
      const dirs:Array<THREE.Vector3>=[];
      for(let i=0;i<shell.pos.length/3;i++){const y=Math.random()*2-1,a=Math.random()*Math.PI*2,q=Math.sqrt(1-y*y);dirs.push(new THREE.Vector3(Math.cos(a)*q,y,Math.sin(a)*q));}
      moving.push((t,p)=>{const expansion=.8+1.9*THREE.MathUtils.smoothstep(p,0,1)*pv("speed",1);(shell.obj.material as THREE.PointsMaterial).opacity=THREE.MathUtils.clamp(.72/Math.sqrt(pv("density",1)),.2,1);for(let i=0;i<shell.pos.length/3;i++){const d=dirs[i],bipolar=1+.55*Math.pow(Math.abs(d.y),3),r=expansion*bipolar*(.94+.06*Math.sin(i*1.73));shell.pos[i*3]=d.x*r*.78;shell.pos[i*3+1]=d.y*r*1.28;shell.pos[i*3+2]=d.z*r*.78;}shell.geo.attributes.position.needsUpdate=true;});
    } else if (id === "crystal") {
      sphere(1.5,new THREE.MeshPhysicalMaterial({color:0x8fcaff,transparent:true,opacity:.16,roughness:.2,metalness:.1}));
      const pts:THREE.Vector3[]=[];for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++)for(let z=-5;z<=5;z++)if(x*x+y*y+z*z<=25)pts.push(new THREE.Vector3(x*.23,y*.23,z*.23));
      const crystal=pointCloud(pts.length,new THREE.PointsMaterial({color:0xd9f1ff,size:.075,transparent:true,opacity:.9,depthWrite:false}));pts.forEach((v,i)=>{crystal.pos[i*3]=v.x;crystal.pos[i*3+1]=v.y;crystal.pos[i*3+2]=v.z;});crystal.geo.attributes.position.needsUpdate=true;
      moving.push((t,p)=>{group.rotation.y=t*.025;const q=THREE.MathUtils.smoothstep(p,.1,.9)*pv("density",1)/Math.max(.2,pv("temperature",1));(crystal.obj.material as THREE.PointsMaterial).opacity=THREE.MathUtils.clamp(.35+q*.6,.1,1);});
    } else if (id === "wind") {
      sphere(1.0,hotMat);const wind=pointCloud(low?1000:3000,new THREE.PointsMaterial({color:0xffd2a3,size:.045,transparent:true,opacity:.82,depthWrite:false}));
      moving.push(t=>{for(let i=0;i<wind.pos.length/3;i++){const u=(i/(wind.pos.length/3)+t*.035*pv("mass",1))%1,a=i*2.39996;const r=1.15+u*4.5*pv("speed",1);wind.pos[i*3]=Math.cos(a)*r;wind.pos[i*3+1]=Math.sin(a*1.7+t)*r*.18;wind.pos[i*3+2]=Math.sin(a)*r;}wind.geo.attributes.position.needsUpdate=true;});
    } else if (id === "starquake") {
      const star=sphere(1.45,new THREE.MeshPhysicalMaterial({color:0x9dcfff,emissive:0x183f9a,emissiveIntensity:.35,roughness:.24}));
      const cracks:THREE.Line[]=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;cracks.push(path(u=>new THREE.Vector3(Math.cos(a)*1.45*Math.cos(u*1.1),Math.sin(u*1.1)*1.45,Math.sin(a)*1.45*Math.cos(u*1.1)),70));}
      moving.push((t,p)=>{const q=THREE.MathUtils.smoothstep(p,.45,.55);star.scale.set(1+q*.04*pv("strength",1)*pv("field",1),1-q*.03*pv("strength",1),1+q*.04*pv("strength",1));cracks.forEach(c=>{(c.material as THREE.LineBasicMaterial).opacity=.12+q*.62;});});
    } else if (id === "glitch") {
      const star=sphere(1.15,hotMat);const marker=ring(1.5,.028,0xd5efff,.7);
      const beam=sphere(.06,new THREE.MeshBasicMaterial({color:0xffffff}));beam.position.x=1.4;
      moving.push((t,p)=>{const glitch=THREE.MathUtils.smoothstep(p,.48,.52);const spin=t*pv("rotation",1)*(.42+glitch*.16*pv("strength",1));star.rotation.y=spin;marker.rotation.z=spin;beam.position.set(1.42*Math.cos(spin),0,1.42*Math.sin(spin));});
    } else if (id === "hotspots") {
      const rotatingStar = new THREE.Group(); group.add(rotatingStar);
      const starMesh = new THREE.Mesh(new THREE.SphereGeometry(1.2, low ? 40 : 72, low ? 28 : 48), new THREE.MeshPhysicalMaterial({color:0x5e8fca,roughness:.32,metalness:.08,clearcoat:.5}));
      rotatingStar.add(starMesh);
      const spots=[new THREE.Mesh(new THREE.SphereGeometry(.19,24,16),new THREE.MeshBasicMaterial({color:0xfff0c7})),new THREE.Mesh(new THREE.SphereGeometry(.16,24,16),new THREE.MeshBasicMaterial({color:0xffd69a}))];
      spots[0].position.set(.55,.96,.35); spots[1].position.set(-.55,-.96,-.35);
      spots.forEach(spot=>rotatingStar.add(spot));
      moving.push(t=>{rotatingStar.rotation.set(THREE.MathUtils.degToRad(pv("inclination",35)), t*.62*pv("rotation",1), .08);});
    } else if (id === "cooling") {
      const shells=[1.5,1.15,.72].map((r,i)=>sphere(r,new THREE.MeshPhysicalMaterial({color:[0x9ddcff,0x557bb8,0x23375d][i],transparent:true,opacity:.2+i*.08,roughness:.25,side:THREE.DoubleSide})));
      moving.push((t,p)=>{const heat=pv("temperature",1)*(1-THREE.MathUtils.smoothstep(p,0,1))/Math.sqrt(pv("mass",1));(shells[0].material as THREE.MeshPhysicalMaterial).emissive.setRGB(.05+.35*heat,.08+.5*heat,.12+.7*heat);});
    } else if (id === "interior") {
      const crust=sphere(1.55,new THREE.MeshPhysicalMaterial({color:0x4976b8,transparent:true,opacity:.22,side:THREE.DoubleSide}));
      const mantle=sphere(1.12,new THREE.MeshPhysicalMaterial({color:0x8ebce8,transparent:true,opacity:.32,side:THREE.DoubleSide}));
      const core=sphere(.68,new THREE.MeshPhysicalMaterial({color:0xe0a1a0,transparent:true,opacity:.75,roughness:.3}));
      const cut=new THREE.Mesh(new THREE.CircleGeometry(1.58,64),new THREE.MeshBasicMaterial({color:0x02050b,side:THREE.DoubleSide}));cut.position.z=1.58;group.add(cut);
      moving.push(()=>{const compactness=Math.pow(pv("mass",1.4)/1.4,.12),contrast=Math.pow(pv("density",1),.08);crust.scale.setScalar(compactness);mantle.scale.setScalar(compactness*contrast);core.scale.setScalar(compactness*contrast);});
    }

    // Fit the complete experiment, not the decorative background, into the viewport.
    // Run each model once at t=0 so animated particle clouds are included in the bounds.
    moving.forEach(fn => fn(0, state.current.progress));
    group.traverse(object => {
      const geometry = (object as THREE.Mesh).geometry;
      if (geometry instanceof THREE.BufferGeometry) {
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      }
    });
    const frameBounds = new THREE.Box3().setFromObject(group);
    const frameSphere = frameBounds.getBoundingSphere(new THREE.Sphere());
    if (Number.isFinite(frameSphere.radius) && frameSphere.radius > 0) {
      group.position.sub(frameSphere.center);
    }
    const fitDistanceFor = (width: number) => {
      const aspect = Math.max(0.35, width / 500);
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
      const limitingHalfFov = Math.max(0.08, Math.min(verticalHalfFov, horizontalHalfFov));
      return THREE.MathUtils.clamp((Math.max(frameSphere.radius, 1.8) / Math.sin(limitingHalfFov)) * 1.2, 7, 52);
    };
    let fitDistance = fitDistanceFor(root.clientWidth);
    let zoomScale = 1;
    camera.position.set(0, fitDistance * 0.32, fitDistance);
    camera.lookAt(target);

    let yaw=0,pitch=.28,drag=false,px=0,py=0,frame=0,lastRender=0;
    const down=(e:PointerEvent)=>{drag=true;px=e.clientX;py=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);};
    const move=(e:PointerEvent)=>{if(!drag)return;yaw+=(e.clientX-px)*.0045;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-py)*.0035,-.7,1.05);px=e.clientX;py=e.clientY;};
    const up=()=>{drag=false;};
    const wheel=(e:WheelEvent)=>{e.preventDefault();zoomScale=THREE.MathUtils.clamp(zoomScale*(e.deltaY>0?1.08:.92),.55,2.4);camera.position.set(0,fitDistance*.32*zoomScale,fitDistance*zoomScale);camera.lookAt(target);};
    renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointerup",up);renderer.domElement.addEventListener("pointercancel",up);renderer.domElement.addEventListener("wheel",wheel,{passive:false});
    const resize=new ResizeObserver(()=>{const w=Math.max(1,root.clientWidth);camera.aspect=w/500;camera.updateProjectionMatrix();renderer.setSize(w,500);fitDistance=fitDistanceFor(w);camera.position.set(0,fitDistance*.32*zoomScale,fitDistance*zoomScale);camera.lookAt(target);});resize.observe(root);
    const animate=(now:number)=>{frame=requestAnimationFrame(animate);if(now-lastRender<(low?1000/30:1000/50))return;lastRender=now;const p=state.current.progress,t=p*40;moving.forEach(fn=>fn(t,p));group.rotation.y=yaw;group.rotation.x=pitch;renderer.render(scene,camera);};
    frame=requestAnimationFrame(animate);
    return()=>{cancelAnimationFrame(frame);resize.disconnect();renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);renderer.domElement.removeEventListener("wheel",wheel);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});renderer.dispose();photosphere.dispose();renderer.domElement.remove();};
  }, [lab.id]);
  return <div ref={host} className="relative overflow-hidden rounded-lg border border-white/10 bg-[#02050b]" style={{height:500}}><div className="pointer-events-none absolute left-3 top-3 z-10 rounded-full border border-cyan-200/20 bg-slate-950/75 px-3 py-1.5 text-[10px] font-mono tracking-widest text-cyan-100">PHYSICAL MODEL · 3D</div><div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded bg-slate-950/75 px-2 py-1 text-[10px] text-slate-300">Перетаскивайте · колесо — масштаб</div></div>;
}

const SIMPLE_EXPERIMENTS: Record<string, { title: string; instruction: string; observation: string }> = {
  reconnection:{title:"Простой опыт: энергия магнитного поля",instruction:"Сначала поставьте напряжённость поля на минимум, затем постепенно увеличивайте её. Сравните длину и скорость противоположных струй.",observation:"Более сильное магнитное поле содержит больший запас энергии; при пересоединении часть этой энергии переходит в движение и нагрев плазмы."},
  kelvin:{title:"Простой опыт: два потока рядом",instruction:"Увеличивайте разность скоростей двух слоёв. Затем измените контраст плотностей и посмотрите, как меняется форма границы.",observation:"Сдвиг скорости усиливает закручивание границы. Плотности двух сред влияют на симметрию и развитие вихрей."},
  rayleigh:{title:"Простой опыт: тяжёлая среда над лёгкой",instruction:"Увеличьте ускорение границы, затем измените контраст плотностей. Следите за ростом пальцев плотного вещества.",observation:"Чем сильнее ускорение и контраст плотностей, тем быстрее растут характерные пальцеобразные структуры."},
  mri:{title:"Простой опыт: сцепленные магнитным полем кольца",instruction:"Меняйте напряжённость магнитного поля и темп аккреции. Сравните вращение диска и движение вещества к центру.",observation:"Магнитное напряжение связывает соседние области диска и помогает переносить угловой момент наружу, позволяя веществу двигаться внутрь."},
  shock:{title:"Простой опыт: ударная волна в газе",instruction:"Измените скорость фронта, затем плотность газа. Сравните радиус фронта и распределение вещества позади него.",observation:"Быстрый фронт проходит большее расстояние за то же время; плотность среды меняет степень сжатия за фронтом."}
};
\nconst GROUPS: Group[] = ["Гравитация","Плазма и излучение","Галактики","Жизненный цикл звёзд","Нейтронные звёзды"];

export function ExtendedLabsPage() {
  const [group,setGroup]=useState<Group>(GROUPS[0]);
  const [selected,setSelected]=useState(LABS[0].id);
  const [progress,setProgress]=useState(0);
  
  const [parameters,setParameters]=useState<Record<string,number>>(()=>Object.fromEntries(LABS.flatMap(x=>(PARAMS[x.id]??[]).map(p=>[x.id+":"+p.key,p.value]))));
  useEffect(()=>{const id=window.setInterval(()=>setProgress(v=>(v+0.002)%1),80);return()=>window.clearInterval(id);},[]);

  const lab=useMemo(()=>LABS.find(x=>x.id===selected)??LABS[0],[selected]);
  const entries=LABS.filter(x=>x.group===group);
  return <div className="space-y-6 p-4 sm:p-8 lg:p-10">
    <PageHeader index="25" title="Расширенная астрофизическая лаборатория" kicker="Пять направлений · 25 новых экспериментов">Дополнительные эксперименты к существующим лабораториям. Выбирайте явление, меняйте параметры и наблюдайте качественную интерактивную 3D-модель. Это наглядные модели, а не полноценные численные расчёты гидродинамики или общей теории относительности.</PageHeader>
    <div className="flex flex-wrap gap-2">{GROUPS.map(g=><button key={g} type="button" onClick={()=>{setGroup(g);setSelected(LABS.find(x=>x.group===g)!.id);setProgress(0);}} className={`rounded-md border px-3 py-2 text-xs transition-colors ${group===g?"border-cyan-300/40 bg-cyan-300/10 text-cyan-100":"border-glass-border text-muted-foreground hover:bg-accent"}`}>{g}</button>)}</div>
    <div className="grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)]">
      <Panel title={group}>
        <div className="max-h-[610px] space-y-1 overflow-y-auto pr-1">{entries.map((item,i)=><button key={item.id} type="button" onClick={()=>{setSelected(item.id);setProgress(0);}} className={`w-full rounded-md border px-3 py-3 text-left transition-colors ${selected===item.id?"border-primary/40 bg-primary/10 text-foreground":"border-transparent text-muted-foreground hover:bg-accent/70"}`}><span className="mr-2 font-mono text-[10px] opacity-50">0{i+1}</span><span className="text-sm">{item.title}</span></button>)}</div>
      </Panel>
      <div className="space-y-4">
        <Panel title={lab.title}>
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{lab.summary}</p>
          <Scene key={lab.id} lab={lab} progress={progress} parameters={Object.fromEntries((PARAMS[lab.id]??[]).map(p=>[p.key,parameters[lab.id+":"+p.key]??p.value]))}/>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">Изменяйте физические условия — модель пересчитывает движение.</span><button type="button" onClick={()=>setParameters(current=>({...current,...Object.fromEntries((PARAMS[lab.id]??[]).map(p=>[lab.id+":"+p.key,p.value]))}))} className="rounded-md border border-glass-border px-3 py-2 text-xs text-muted-foreground hover:bg-accent">Сбросить параметры</button></div>
        </Panel>
        <Panel title="Физические параметры"><div className="grid gap-5 sm:grid-cols-2">{(PARAMS[lab.id]??[]).map(p=><SliderField key={p.key} id={lab.id+"-"+p.key} label={p.label} value={parameters[lab.id+":"+p.key]??p.value} min={p.min} max={p.max} step={p.step} displayValue={(parameters[lab.id+":"+p.key]??p.value).toFixed(p.step<1?1:0)+" "+p.unit} hint={p.hint} onChange={v=>setParameters(current=>({...current,[lab.id+":"+p.key]:v}))}/>)}</div><p className="mt-4 text-xs leading-relaxed text-muted-foreground">Параметры относятся только к выбранному явлению. Значения меняют соответствующие скорости, масштабы и динамику модели; это качественная физическая модель, не высокоточный численный решатель.</p></Panel>
        {SIMPLE_EXPERIMENTS[lab.id] && <Panel title={SIMPLE_EXPERIMENTS[lab.id].title}><p className="text-sm leading-relaxed text-muted-foreground">{SIMPLE_EXPERIMENTS[lab.id].instruction}</p><p className="mt-2 text-sm leading-relaxed text-foreground">{SIMPLE_EXPERIMENTS[lab.id].observation}</p></Panel>}\n        <ExperimentGuide title="Физический механизм" reference="Сначала посмотрите на движение в сцене. Ниже — простое объяснение того, что именно происходит." observe={lab.summary} mechanism={lab.mechanism} limits="Визуальная 3D-модель предназначена для изучения качественной геометрии и динамики. Она не заменяет численное моделирование с реальными начальными условиями."/>
        <Panel title="Формула и физический смысл"><div className="font-mono text-lg text-primary">{lab.formula}</div><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{lab.mechanism}</p></Panel>
      </div>
    </div>
    <Panel title="Все 25 дополнений"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{LABS.map((item,i)=><button type="button" key={item.id} onClick={()=>{setGroup(item.group);setSelected(item.id);setProgress(0);}} className="rounded-md border border-glass-border p-3 text-left hover:border-primary/30 hover:bg-accent/40"><div className="text-[10px] uppercase tracking-wider text-primary">{item.group}</div><div className="mt-1 text-sm">{String(i+1).padStart(2,"0")} · {item.title}</div></button>)}</div></Panel>
  </div>;
}
