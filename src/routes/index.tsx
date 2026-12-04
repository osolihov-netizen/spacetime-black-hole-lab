import { createFileRoute } from "@tanstack/react-router";
import { SimViewport } from "@/components/sim/SimViewport";
import { Telemetry } from "@/components/sim/Telemetry";
import { ControlPanel } from "@/components/sim/ControlPanel";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Spacetime Lab — Live Black Hole Simulation" }, { name: "description", content: "A live, simplified WebGL simulation of a black hole with lensing and an accretion disk." }, { property: "og:title", content: "Spacetime Lab" }, { property: "og:description", content: "Live black hole simulation with lensing and an accretion disk." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Index,
});

function Index() {
  return (
    <section className="relative lg:h-[calc(100svh-3.5rem)] lg:min-h-[640px]">
      <div className="relative h-[62svh] min-h-[380px] lg:absolute lg:inset-0 lg:h-auto">
        <SimViewport />
        <div className="pointer-events-none absolute left-6 top-6">
          <div className="label-caps text-primary">Object 01 · Rotating black hole (simplified)</div>
          <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight">Event Horizon Visualizer</h1>
        </div>
      </div>
      <div className="grid gap-3 p-4 lg:contents">
        <Telemetry className="lg:absolute lg:right-6 lg:top-6 lg:w-72" />
        <ControlPanel className="lg:absolute lg:bottom-6 lg:right-6 lg:w-80" />
      </div>
    </section>
  );
}
