import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { simStore } from "@/lib/sim-store";

const BlackHoleScene = lazy(() => import("./BlackHoleScene"));

class SceneBoundary extends Component<{ children: ReactNode; onError: (m: string) => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch(err: unknown) {
    console.error(err);
    this.props.onError("The simulation could not start in this browser.");
  }
  override render() { return this.state.failed ? null : this.props.children; }
}

function Loading() {
  return (
    <div className="absolute inset-0 grid place-items-center" role="status">
      <div className="flex flex-col items-center gap-4">
        <div className="relative size-16">
          <div className="absolute inset-0 rounded-full border border-primary/20" />
          <div className="absolute inset-0 animate-spin rounded-full border-t border-primary motion-reduce:animate-none" />
        </div>
        <span className="label-caps">Initializing simulation</span>
      </div>
    </div>
  );
}

function Fallback({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-fallback-hole p-6">
      <div className="glass max-w-sm rounded-xl p-5 text-center">
        <AlertTriangle className="mx-auto size-5 text-amber" aria-hidden />
        <p className="mt-3 text-sm font-medium">3D view unavailable</p>
        <p className="mt-1 text-sm text-muted-foreground">{message} The controls, telemetry and calculators still work.</p>
        <button onClick={onRetry} className="mt-4 inline-flex items-center gap-2 rounded-md border border-glass-border px-3 py-1.5 text-xs transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
          <RotateCcw className="size-3.5" aria-hidden /> Try again
        </button>
      </div>
    </div>
  );
}

export function SimViewport() {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) simStore.set({ paused: true });
  }, []);

  const fail = (m: string) => { setError(m); setStatus("error"); };

  return (
    <div className="absolute inset-0 overflow-hidden bg-background" aria-label="Live black hole simulation" role="img">
      <ClientOnly fallback={<Loading />}>
        {status !== "error" && (
          <SceneBoundary key={attempt} onError={fail}>
            <Suspense fallback={<Loading />}>
              <BlackHoleScene onReady={() => setStatus("ready")} onError={fail} />
            </Suspense>
          </SceneBoundary>
        )}
        {status === "loading" && <Loading />}
        {status === "error" && <Fallback message={error} onRetry={() => { setStatus("loading"); setAttempt((a) => a + 1); }} />}
      </ClientOnly>
    </div>
  );
}
