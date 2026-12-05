import { createFileRoute } from "@tanstack/react-router";
import { OrbitalMotionLab } from "@/components/experiments/OrbitalMotionLab";

export const Route = createFileRoute("/orbital-motion")({
  head: () => ({
    meta: [
      { title: "Орбитальное движение · SPACETIME LAB" },
      { name: "description", content: "Интерактивная ньютоновская модель движения двух тел вокруг общего центра масс." },
      { property: "og:title", content: "Орбитальное движение · SPACETIME LAB" },
      { property: "og:description", content: "Исследуйте орбиты, скорости, периоды, силу тяготения и энергию двух тел." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrbitalMotionLab,
});
