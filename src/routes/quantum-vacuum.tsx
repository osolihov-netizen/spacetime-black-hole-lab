import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/lab/PageHeader";
export const Route = createFileRoute("/quantum-vacuum")({
  head: () => ({ meta: [{ title: "Quantum Vacuum · Spacetime Lab" }, { name: "description", content: "Hawking temperature and evaporation as a function of mass." }, { property: "og:title", content: "Quantum Vacuum · Spacetime Lab" }, { property: "og:description", content: "Hawking temperature and evaporation as a function of mass." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <div className="p-6 sm:p-10"><PageHeader index="04" title="Quantum Vacuum" kicker="Module">Hawking temperature and evaporation as a function of mass.</PageHeader></div>,
});
