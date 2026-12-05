import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/black-hole-merger")({
  head: () => ({ meta: [{ title: "Слияние чёрных дыр · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: слияние чёрных дыр." }] }),
  component: () => <AstroExperimentPage experiment="blackHoleMerger" />,
});
