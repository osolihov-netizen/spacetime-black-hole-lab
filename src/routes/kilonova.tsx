import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/kilonova")({
  head: () => ({ meta: [{ title: "Килонова · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория слияния нейтронных звёзд, выброса вещества и r-процесса." }] }),
  component: () => <AstroExperimentPage experiment="kilonova" />,
});
