import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/lab/PageHeader";
export const Route = createFileRoute("/experiments")({
  head: () => ({ meta: [{ title: "Experiments · Spacetime Lab" }, { name: "description", content: "Preset simulator configurations to compare spin, mass and lensing." }, { property: "og:title", content: "Experiments · Spacetime Lab" }, { property: "og:description", content: "Preset simulator configurations to compare spin, mass and lensing." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <div className="p-6 sm:p-10"><PageHeader index="06" title="Experiments" kicker="Module">Preset simulator configurations to compare spin, mass and lensing.</PageHeader></div>,
});
