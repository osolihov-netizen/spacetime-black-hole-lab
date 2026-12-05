import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/spectroscopy")({
  head: () => ({ meta: [{ title: "Спектроскопия звёзд · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: спектроскопия звёзд." }] }),
  component: () => <AstroExperimentPage experiment="spectroscopy" />,
});
