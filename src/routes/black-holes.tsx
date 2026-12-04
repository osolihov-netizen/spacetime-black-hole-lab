import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/lab/PageHeader";
export const Route = createFileRoute("/black-holes")({
  head: () => ({ meta: [{ title: "Black Holes · Spacetime Lab" }, { name: "description", content: "Mass classes, horizons and the innermost stable orbit versus spin." }, { property: "og:title", content: "Black Holes · Spacetime Lab" }, { property: "og:description", content: "Mass classes, horizons and the innermost stable orbit versus spin." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <div className="p-6 sm:p-10"><PageHeader index="03" title="Black Holes" kicker="Module">Mass classes, horizons and the innermost stable orbit versus spin.</PageHeader></div>,
});
