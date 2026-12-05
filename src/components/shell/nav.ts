import { Atom, LayoutDashboard, Orbit, FlaskConical, Waves, CircleDot } from "lucide-react";

export const NAV = [
  { to: "/", label: "Обзор", icon: LayoutDashboard },
  { to: "/gravity-lab", label: "Гравитация", icon: Orbit },
  { to: "/black-holes", label: "Чёрные дыры", icon: CircleDot },
  { to: "/orbital-motion", label: "Орбитальное движение", icon: Orbit },
  { to: "/quantum-vacuum", label: "Квантовый вакуум", icon: Waves },
  { to: "/relativity", label: "Относительность", icon: Atom },
  { to: "/experiments", label: "Эксперименты", icon: FlaskConical },
] as const;
