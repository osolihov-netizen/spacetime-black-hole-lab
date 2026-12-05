import { createFileRoute } from "@tanstack/react-router";
import { BlackHoleLab } from "@/components/experiments/BlackHoleLab";

export const Route = createFileRoute("/black-holes")({
  head: () => ({
    meta: [
      { title: "Чёрные дыры · SPACETIME LAB" },
      { name: "description", content: "Интерактивные расчёты горизонта Керра, ISCO, температуры Хокинга и времени испарения." },
      { property: "og:title", content: "Чёрные дыры · SPACETIME LAB" },
      { property: "og:description", content: "Исследуйте, как масса и вращение меняют характеристики чёрной дыры." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlackHoleLab,
});
