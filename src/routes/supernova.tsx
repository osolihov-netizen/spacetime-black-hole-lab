import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/supernova")({
  head: () => ({ meta: [{ title: "Взрыв сверхновой · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: взрыв сверхновой." }] }),
  component: () => <AstroExperimentPage experiment="supernova" />,
});
