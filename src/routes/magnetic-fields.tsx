import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/magnetic-fields")({
  head: () => ({ meta: [{ title: "Магнитные поля звёзд · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: магнитные поля звёзд." }] }),
  component: () => <AstroExperimentPage experiment="magnetism" />,
});
