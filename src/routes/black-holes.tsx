import { createFileRoute } from "@tanstack/react-router";
import { BlackHoleLab } from "@/components/experiments/BlackHoleLab";

export const Route = createFileRoute("/black-holes")({
  head: () => ({
    meta: [
      { title: "Чёрные дыры · SPACETIME LAB" },
      { name: "description", content: "Интерактивная модель чёрной дыры: горизонт событий, вращение, аккреционный диск и радиус ISCO." },
      { property: "og:title", content: "Чёрные дыры · SPACETIME LAB" },
      { property: "og:description", content: "Исследуйте горизонт, вращение чёрной дыры, ISCO и температуру Хокинга." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlackHoleLab,
});
