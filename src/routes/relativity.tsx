import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/lab/PageHeader";
export const Route = createFileRoute("/relativity")({
  head: () => ({ meta: [{ title: "Relativity · Spacetime Lab" }, { name: "description", content: "Lorentz factor, time dilation and length contraction at high speed." }, { property: "og:title", content: "Relativity · Spacetime Lab" }, { property: "og:description", content: "Lorentz factor, time dilation and length contraction at high speed." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <div className="p-6 sm:p-10"><PageHeader index="05" title="Relativity" kicker="Module">Lorentz factor, time dilation and length contraction at high speed.</PageHeader></div>,
});
