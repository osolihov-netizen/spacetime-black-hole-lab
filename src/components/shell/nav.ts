import { Activity, Atom, CircleDot, Flame, FlaskConical, GitMerge, LayoutDashboard, Magnet, Orbit, Radio, Sparkles, Sun, Telescope, Waves, Microscope } from "lucide-react";

export const NAV = [
  { to: "/", label: "Обзор", icon: LayoutDashboard },
  { to: "/gravity-lab", label: "Гравитация", icon: Orbit },
  { to: "/black-holes", label: "Чёрные дыры", icon: CircleDot },
  { to: "/spaghettification", label: "Спагеттификация", icon: Activity },
  { to: "/orbital-motion", label: "Орбиты", icon: Orbit },
  { to: "/quantum-vacuum", label: "Квантовый вакуум", icon: Waves },
  { to: "/relativity", label: "Относительность", icon: Atom },
  { to: "/general-relativity", label: "Общая относительность", icon: Activity },
  { to: "/experiments", label: "Двойная щель", icon: FlaskConical },
  { to: "/pulsar", label: "Пульсар", icon: Radio },
  { to: "/kilonova", label: "Килонова", icon: Sparkles },
  { to: "/black-hole-merger", label: "Слияние чёрных дыр", icon: GitMerge },
  { to: "/supernova", label: "Сверхновая", icon: Flame },
  { to: "/relativistic-jets", label: "Релятивистские джеты", icon: Sparkles },
  { to: "/gravitational-lensing", label: "Гравитационная линза", icon: Telescope },
  { to: "/galaxy-collision", label: "Столкновение галактик", icon: Orbit },
  { to: "/gravitational-waves", label: "Гравитационные волны", icon: Waves },
  { to: "/magnetic-fields", label: "Магнитные поля", icon: Magnet },
  { to: "/spectroscopy", label: "Спектроскопия", icon: Activity },
  { to: "/stellar-fusion", label: "Термоядерный синтез", icon: Sun },\n  { to: "/extended-labs", label: "Ещё 25 экспериментов", icon: Microscope },
] as const;
