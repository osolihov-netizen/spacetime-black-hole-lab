import { createFileRoute } from "@tanstack/react-router";
import { InterferenceLab } from "@/components/experiments/InterferenceLab";

export const Route = createFileRoute("/experiments")({
  head: () => ({
    meta: [
      { title: "Собственный эксперимент · SPACETIME LAB" },
      { name: "description", content: "Двухщелевой опыт с настройкой волны и щелей, запуском и накоплением интерференционной картины." },
      { property: "og:title", content: "Собственный эксперимент · SPACETIME LAB" },
      { property: "og:description", content: "Запускайте регистрацию событий и исследуйте интерференцию двух щелей." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InterferenceLab,
});
