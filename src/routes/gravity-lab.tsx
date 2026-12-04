import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/lab/PageHeader";
export const Route = createFileRoute("/gravity-lab")({
  head: () => ({ meta: [{ title: "Gravity Lab · Spacetime Lab" }, { name: "description", content: "Escape velocity, orbits and gravitational time dilation around compact masses." }, { property: "og:title", content: "Gravity Lab · Spacetime Lab" }, { property: "og:description", content: "Escape velocity, orbits and gravitational time dilation around compact masses." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <div className="p-6 sm:p-10"><PageHeader index="02" title="Gravity Lab" kicker="Module">Escape velocity, orbits and gravitational time dilation around compact masses.</PageHeader></div>,
});
