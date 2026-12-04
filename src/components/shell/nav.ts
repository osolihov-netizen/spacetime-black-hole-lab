import { Atom, Gauge, LayoutDashboard, Orbit, FlaskConical, Waves } from "lucide-react";

export const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/gravity-lab", label: "Gravity Lab", icon: Orbit },
  { to: "/black-holes", label: "Black Holes", icon: Gauge },
  { to: "/quantum-vacuum", label: "Quantum Vacuum", icon: Waves },
  { to: "/relativity", label: "Relativity", icon: Atom },
  { to: "/experiments", label: "Experiments", icon: FlaskConical },
] as const;
