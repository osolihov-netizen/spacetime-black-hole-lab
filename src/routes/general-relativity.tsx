import { createFileRoute } from "@tanstack/react-router";
import { GeneralRelativityLab } from "@/components/experiments/GeneralRelativityLab";

export const Route = createFileRoute("/general-relativity")({
  head: () => ({
    meta: [
      { title: "Общая теория относительности · SPACETIME LAB" },
      { name: "description", content: "Интерактивная модель искривления пространства-времени, гравитационного замедления времени и отклонения света." },
      { property: "og:title", content: "Общая теория относительности · SPACETIME LAB" },
      { property: "og:description", content: "Исследуйте геометрию пространства-времени, ход часов и гравитационное линзирование." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GeneralRelativityLab,
});
