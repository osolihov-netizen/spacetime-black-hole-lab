import { createFileRoute } from "@tanstack/react-router";
import { GravityLab } from "@/components/experiments/GravityLab";

export const Route = createFileRoute("/gravity-lab")({
  head: () => ({
    meta: [
      { title: "Гравитационная лаборатория · SPACETIME LAB" },
      { name: "description", content: "Интерактивный опыт: массы, расстояние, сила тяготения и рассчитанные орбиты двух тел." },
      { property: "og:title", content: "Гравитационная лаборатория · SPACETIME LAB" },
      { property: "og:description", content: "Изменяйте массы и расстояние, рассчитывайте силу и наблюдайте орбиты." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GravityLab,
});
