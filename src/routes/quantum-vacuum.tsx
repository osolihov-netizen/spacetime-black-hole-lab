import { createFileRoute } from "@tanstack/react-router";
import { CasimirLab } from "@/components/experiments/CasimirLab";

export const Route = createFileRoute("/quantum-vacuum")({
  head: () => ({
    meta: [
      { title: "Квантовый вакуум · SPACETIME LAB" },
      { name: "description", content: "Интерактивный опыт с эффектом Казимира: зазор, площадь пластин, давление и сила." },
      { property: "og:title", content: "Квантовый вакуум · SPACETIME LAB" },
      { property: "og:description", content: "Изменяйте расстояние между пластинами и рассчитывайте силу Казимира." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CasimirLab,
});
