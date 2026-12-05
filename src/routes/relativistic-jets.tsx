import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/relativistic-jets")({
  head: () => ({ meta: [{ title: "Релятивистские джеты · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: релятивистские джеты." }] }),
  component: () => <AstroExperimentPage experiment="jets" />,
});
