import { createFileRoute } from "@tanstack/react-router";
import { RelativityLab } from "@/components/experiments/RelativityLab";

export const Route = createFileRoute("/relativity")({
  head: () => ({
    meta: [
      { title: "Теория относительности · SPACETIME LAB" },
      { name: "description", content: "Фактор Лоренца, замедление времени, сокращение длины и энергия при скорости ниже скорости света." },
      { property: "og:title", content: "Теория относительности · SPACETIME LAB" },
      { property: "og:description", content: "Управляйте скоростью тела и сравнивайте время, длину и энергию." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RelativityLab,
});
