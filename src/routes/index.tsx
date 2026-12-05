import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { OrbitalMotionLab } from "@/components/experiments/OrbitalMotionLab";
import { FormulaPanel } from "@/components/lab/ExperimentUI";

const MODULES = [
  { to: "/gravity-lab", index: "02", title: "Гравитационная лаборатория", description: "Сила Ньютона и движение двух масс вокруг центра масс." },
  { to: "/black-holes", index: "03", title: "Орбитальное движение", description: "Два тела, общий центр масс, закон тяготения, скорости и энергия орбит." },
  { to: "/quantum-vacuum", index: "04", title: "Квантовый вакуум", description: "Притяжение идеальных пластин вследствие эффекта Казимира." },
  { to: "/relativity", index: "05", title: "Специальная теория относительности", description: "Часы, длина и энергия тела при скорости ниже c." },
  { to: "/general-relativity", index: "07", title: "Общая теория относительности", description: "Искривление пространства-времени, гравитационное замедление часов и отклонение света." },
  { to: "/experiments", index: "06", title: "Собственный эксперимент", description: "Двухщелевая интерференция и накопление отдельных событий." },
  { to: "/gravity-lab", index: "09", title: "Слияние нейтронных звёзд", description: "Сближение двойной системы, гравитационные волны и стадия контакта." },
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SPACETIME LAB — интерактивная лаборатория орбитального движения" },
      { name: "description", content: "Интерактивная модель орбитального движения и эксперименты по гравитации, квантовому вакууму и относительности." },
      { property: "og:title", content: "SPACETIME LAB" },
      { property: "og:description", content: "Живая модель орбитального движения и научные эксперименты с расчётами в СИ." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <OrbitalMotionLab />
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
          <FormulaPanel title="Орбитальное движение" formula="T² = 4π²a³ / [G(m₁ + m₂)]">
            Период T зависит от большой полуоси a и суммы масс обоих тел. G = 6,6743 × 10⁻¹¹ м³·кг⁻¹·с⁻². Все вычисления выполняются в СИ; траектории строятся из решения уравнения Кеплера.
          </FormulaPanel>
          <section className="glass rounded-xl p-5">
            <h2 className="label-caps text-primary">Границы модели</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Главная сцена показывает ньютоновскую задачу двух тел. Положение вычисляется по уравнению Кеплера, а барицентр определяется из отношения масс. Размеры объектов условны и увеличены для наглядности; расчёт расстояний, скоростей, сил и энергий выполняется отдельно в единицах СИ.</p>
          </section>
        </div>
      </section>
    </>
  );
}
