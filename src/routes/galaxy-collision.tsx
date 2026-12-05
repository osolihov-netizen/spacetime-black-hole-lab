import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/galaxy-collision")({
  head: () => ({ meta: [{ title: "Столкновение галактик · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: столкновение галактик." }] }),
  component: () => <AstroExperimentPage experiment="galaxies" />,
});
