import { createFileRoute } from "@tanstack/react-router";
import { AstroExperimentPage } from "@/components/experiments/AstroExperimentPage";

export const Route = createFileRoute("/stellar-fusion")({
  head: () => ({ meta: [{ title: "Термоядерный синтез · SPACETIME LAB" }, { name: "description", content: "Интерактивная 3D-лаборатория: термоядерный синтез." }] }),
  component: () => <AstroExperimentPage experiment="fusion" />,
});
