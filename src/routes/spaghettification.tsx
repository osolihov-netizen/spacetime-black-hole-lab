import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/spaghettification")({
  head: () => ({ meta: [{ title: "Спагеттификация · SPACETIME LAB" }, { name: "description", content: "Динамическая 3D-модель приливного растяжения объекта у чёрной дыры." }] }),
  component: () => <AstroExperimentPage experiment="spaghettification" />,
});
