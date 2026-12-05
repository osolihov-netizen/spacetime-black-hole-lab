import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/gravitational-waves")({
  head: () => ({ meta: [{ title: "Гравитационные волны · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: гравитационные волны." }] }),
  component: () => <AstroExperimentPage experiment="waves" />,
});
