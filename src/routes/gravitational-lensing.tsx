import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/gravitational-lensing")({
  head: () => ({ meta: [{ title: "Гравитационная линза · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: гравитационная линза." }] }),
  component: () => <AstroExperimentPage experiment="lensing" />,
});
