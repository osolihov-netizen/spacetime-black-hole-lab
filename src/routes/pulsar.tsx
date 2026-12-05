import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/pulsar")({
  head: () => ({ meta: [{ title: "Пульсар и нейтронная звезда · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: пульсар и нейтронная звезда." }] }),
  component: () => <AstroExperimentPage experiment="pulsar" />,
});
