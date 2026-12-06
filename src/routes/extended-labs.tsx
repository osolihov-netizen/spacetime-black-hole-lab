import { createFileRoute } from "@tanstack/react-router";
import { ExtendedLabsPage } from "@/components/experiments/ExtendedLabsPage";

export const Route = createFileRoute("/extended-labs")({
  head: () => ({ meta: [{ title: "25 дополнительных экспериментов · SPACETIME LAB" }, { name: "description", content: "Интерактивные эксперименты по гравитации, плазме, галактикам, эволюции звёзд и нейтронным звёздам." }] }),
  component: ExtendedLabsPage,
});
