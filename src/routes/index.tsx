import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { BlackHoleLab } from "@/components/experiments/BlackHoleLab";
import { FormulaPanel } from "@/components/lab/ExperimentUI";

const MODULES = [
  { to: "/gravity-lab", index: "02", title: "Гравитационная лаборатория", description: "Сила Ньютона и движение двух масс вокруг центра масс." },
  { to: "/black-holes", index: "03", title: "Чёрные дыры", description: "Горизонт событий, вращение, аккреционный диск и радиус ISCO." },
  { to: "/orbital-motion", index: "04", title: "Орбитальное движение", description: "Два тела, общий центр масс, закон тяготения, скорости и энергия орбит." },
  { to: "/quantum-vacuum", index: "05", title: "Квантовый вакуум", description: "Притяжение идеальных пластин вследствие эффекта Казимира." },
  { to: "/relativity", index: "06", title: "Специальная теория относительности", description: "Часы, длина и энергия тела при скорости ниже c." },
  { to: "/general-relativity", index: "07", title: "Общая теория относительности", description: "Искривление пространства-времени, гравитационное замедление часов и отклонение света." },
  { to: "/experiments", index: "08", title: "Собственный эксперимент", description: "Двухщелевая интерференция и накопление отдельных событий." },
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SPACETIME LAB — интерактивная лаборатория чёрных дыр и физики" },
      { name: "description", content: "Интерактивная лаборатория: чёрные дыры, орбитальное движение, гравитация, квантовый вакуум и относительность." },
      { property: "og:title", content: "SPACETIME LAB" },
      { property: "og:description", content: "Исследуйте чёрные дыры и физические эксперименты с расчётами." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <BlackHoleLab />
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
          <FormulaPanel title="Горизонт Шварцшильда" formula="r_s = 2GM/c²">
            Для невращающейся чёрной дыры радиус горизонта пропорционален массе M. G — гравитационная постоянная, c — скорость света. Для вращающейся чёрной дыры используется решение Керра, учитывающее угловой момент.
          </FormulaPanel>
          <section className="glass rounded-xl p-5">
            <h2 className="label-caps text-primary">Физическая модель</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Главная сцена посвящена чёрной дыре: горизонт событий, аккреционный диск и влияние вращения. Отдельные лаборатории позволяют исследовать орбитальную динамику, гравитацию, квантовый вакуум и относительность. Визуализации сопровождаются расчётами и описанием границ применимости моделей.</p>
          </section>
        </div>
      </section>
    </>
  );
}
