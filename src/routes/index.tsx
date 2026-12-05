import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { SimViewport } from "@/components/sim/SimViewport";
import { Telemetry } from "@/components/sim/Telemetry";
import { ControlPanel } from "@/components/sim/ControlPanel";
import { FormulaPanel } from "@/components/lab/ExperimentUI";

const MODULES = [
  { to: "/gravity-lab", index: "02", title: "Гравитационная лаборатория", description: "Сила Ньютона и движение двух масс вокруг центра масс." },
  { to: "/black-holes", index: "03", title: "Чёрные дыры", description: "Горизонт событий, вращение, аккреционный диск и радиус ISCO." },
  { to: "/orbital-motion", index: "04", title: "Орбитальное движение", description: "Два тела, общий центр масс, закон тяготения, скорости и энергия орбит." },
  { to: "/quantum-vacuum", index: "05", title: "Квантовый вакуум", description: "Притяжение идеальных пластин вследствие эффекта Казимира." },
  { to: "/relativity", index: "06", title: "Специальная теория относительности", description: "Часы, длина и энергия тела при скорости ниже c." },
  { to: "/general-relativity", index: "07", title: "Общая теория относительности", description: "Искривление пространства-времени, гравитационное замедление часов и отклонение света." },
  { to: "/experiments", index: "08", title: "Двухщелевой эксперимент", description: "Волна, отдельные события и интерференционная картина." },
  { to: "/pulsar", index: "09", title: "Пульсар и нейтронная звезда", description: "Вращение, магнитные полюса и импульсное излучение." },
  { to: "/black-hole-merger", index: "10", title: "Слияние чёрных дыр", description: "Двойная система, слияние горизонтов и гравитационные волны." },
  { to: "/supernova", index: "11", title: "Взрыв сверхновой", description: "Коллапс ядра, ударная волна и выброс звёздного вещества." },
  { to: "/relativistic-jets", index: "12", title: "Релятивистские джеты", description: "Аккреционный диск и полярные струи плазмы." },
  { to: "/gravitational-lensing", index: "13", title: "Гравитационная линза", description: "Отклонение света и искривление изображений далёких источников." },
  { to: "/galaxy-collision", index: "14", title: "Столкновение галактик", description: "Приливные взаимодействия и деформация спиральных систем." },
  { to: "/gravitational-waves", index: "15", title: "Гравитационные волны", description: "Распространение возмущений пространства-времени." },
  { to: "/magnetic-fields", index: "16", title: "Магнитные поля звёзд", description: "Дипольное поле, магнитосфера и заряженные частицы." },
  { to: "/spectroscopy", index: "17", title: "Спектроскопия звёзд", description: "Спектральные линии, химический состав и лучевая скорость." },
  { to: "/stellar-fusion", index: "18", title: "Термоядерный синтез", description: "Реакции в звёздном ядре и происхождение энергии." },
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SPACETIME LAB — интерактивная лаборатория чёрных дыр" },
      { name: "description", content: "Живая симуляция чёрной дыры и интерактивные опыты по гравитации, квантовому вакууму и относительности." },
      { property: "og:title", content: "SPACETIME LAB" },
      { property: "og:description", content: "Живая симуляция чёрной дыры и научные эксперименты с реальными расчётами." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <section className="relative lg:h-[calc(100svh-3.5rem)] lg:min-h-[640px]">
        <div className="relative h-[62svh] min-h-[380px] lg:absolute lg:inset-0 lg:h-auto">
          <SimViewport />
          <div className="pointer-events-none absolute left-6 top-6">
            <div className="label-caps text-primary">Объект 01 · Вращающаяся чёрная дыра (упрощённая модель)</div>
            <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight">Визуализатор горизонта событий</h1>
          </div>
        </div>
        <div className="grid gap-3 p-4 lg:contents">
          <Telemetry className="lg:absolute lg:right-6 lg:top-6 lg:w-72" />
          <ControlPanel className="lg:absolute lg:bottom-6 lg:right-6 lg:w-80" />
        </div>
      </section>
      <section className="border-t border-glass-border p-6 sm:p-10" aria-labelledby="modules-title">
        <div className="mb-6 max-w-2xl">
          <div className="label-caps text-primary">Исследовательские модули</div>
          <h2 id="modules-title" className="font-display mt-2 text-2xl font-semibold">Проверяйте законы физики параметрами</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Каждый опыт пересчитывает физические величины в единицах СИ и меняет визуализацию в соответствии с выбранной моделью.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {MODULES.map((module) => (
            <Link key={module.to} to={module.to} className="glass group rounded-xl p-4 transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring">
              <div className="flex items-center justify-between"><span className="font-mono text-xs text-primary">{module.index}</span><ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden /></div>
              <h3 className="mt-6 font-display text-base font-medium">{module.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{module.description}</p>
            </Link>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <FormulaPanel title="Гравитационный масштаб" formula="r_s = 2GM / c²">
            r_s — радиус Шварцшильда в метрах, G = 6,6743 × 10⁻¹¹ м³·кг⁻¹·с⁻², M — масса в килограммах, c = 299 792 458 м/с. Для вращающейся дыры внешний горизонт дополнительно зависит от a*.
          </FormulaPanel>
          <section className="glass rounded-xl p-5">
            <h2 className="label-caps text-primary">Границы модели</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Главная сцена использует художественное лучевое приближение для линзирования и аккреционного диска. Она не решает уравнения Эйнштейна численно и не воспроизводит полный спектр излучения. Численные радиусы и орбиты рассчитываются отдельно по указанным формулам Керра.</p>
          </section>
        </div>
      </section>
    </>
  );
}
