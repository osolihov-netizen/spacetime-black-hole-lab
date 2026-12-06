import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Settings2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { simStore, useSimClock, useSimParams, type Quality } from "@/lib/sim-store";
import { Logo } from "./Logo";
import { NAV } from "./nav";

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Разделы" className="flex max-h-[calc(100dvh-8rem)] flex-col gap-0.5 overflow-y-auto overscroll-contain">
      {NAV.map(({ to, label, icon: Icon }, i) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          activeOptions={{ exact: to === "/" }}
          className="group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[status=active]:bg-primary/10 data-[status=active]:text-foreground"
        >
          <span className="absolute inset-y-2 left-0 w-px bg-primary opacity-0 shadow-glow transition-opacity group-data-[status=active]:opacity-100" />
          <Icon className="size-4 shrink-0 group-data-[status=active]:text-primary" aria-hidden />
          <span className="truncate">{label}</span>
          <span className="ml-auto font-mono text-[10px] text-muted-foreground/60">0{i + 1}</span>
        </Link>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <Logo />
      <div className="leading-tight">
        <div className="font-display text-sm font-semibold tracking-[0.22em]">SPACETIME</div>
        <div className="label-caps text-[9px] text-primary">Lab · v1.0</div>
      </div>
    </div>
  );
}

const QUALITIES: { id: Quality; label: string }[] = [
  { id: "auto", label: "Авто" },
  { id: "low", label: "Низкое" },
  { id: "high", label: "Высокое" },
];

function SettingsMenu() {
  const p = useSimParams();
  const clock = useSimClock(2);
  return (
    <Popover>
      <PopoverTrigger aria-label="Настройки рендера" className="inline-flex size-9 items-center justify-center rounded-md border border-glass-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <Settings2 className="size-4" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="glass w-72 border-glass-border bg-popover/90">
        <div className="label-caps mb-3 text-primary">Качество рендера</div>
        <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-md border border-glass-border p-1">
          {QUALITIES.map((q) => (
            <button type="button" key={q.id} role="radio" aria-checked={p.quality === q.id} onClick={() => simStore.set({ quality: q.id })}
              className="rounded px-2 py-1.5 text-xs transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-checked:bg-primary/15 aria-checked:text-primary">
              {q.label}
            </button>
          ))}
        </div>
        <dl className="mt-4 space-y-1.5 font-mono text-xs text-muted-foreground">
          <div className="flex justify-between"><dt>Пиксельное отношение</dt><dd className="text-foreground">{clock.ready ? `${clock.pixelRatio.toFixed(2)}×` : "—"}</dd></div>
          <div className="flex justify-between"><dt>Шаги луча</dt><dd className="text-foreground">{clock.ready ? clock.steps : "—"}</dd></div>
          <div className="flex justify-between"><dt>Время кадра</dt><dd className="text-foreground">{clock.frameMs ? `${clock.frameMs.toFixed(1)} мс` : "—"}</dd></div>
        </dl>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Адаптивный режим снижает разрешение при замедлении кадров. При запрете анимации симуляция запускается на паузе.</p>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const p = useSimParams();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const current = NAV.find((n) => (n.to === "/" ? path === "/" : path.startsWith(n.to)))?.label ?? "Обзор";

  return (
    <div className="ambient min-h-screen text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-glass-border bg-rail px-3 py-5 lg:flex">
        <div className="px-2"><Brand /></div>
        <div className="label-caps mt-9 mb-2 px-3">Модули</div>
        <NavList />
        <div className="mt-auto rounded-lg border border-glass-border p-3">
          <div className="label-caps">Модель</div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Упрощённая визуальная модель, а не численный расчёт относительности.</p>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-glass-border bg-background/70 px-4 backdrop-blur-xl sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger aria-label="Открыть навигацию" className="inline-flex size-9 items-center justify-center rounded-md border border-glass-border lg:hidden">
              <Menu className="size-4" aria-hidden />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-glass-border bg-rail p-4">
              <SheetTitle className="sr-only">Навигация</SheetTitle>
              <div className="mb-8 px-2 pt-2"><Brand /></div>
              <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain"><NavList onNavigate={() => setOpen(false)} /></div>
            </SheetContent>
          </Sheet>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-2 text-sm">
              <li className="label-caps hidden sm:block">Spacetime Lab</li>
              <li className="hidden text-muted-foreground/50 sm:block" aria-hidden>/</li>
              <li className="truncate font-medium" aria-current="page">{current}</li>
            </ol>
          </nav>
          <div className="flex items-center gap-2 rounded-full border border-glass-border px-3 py-1.5" role="status" aria-live="polite">
            <span className={`relative flex size-2 ${p.paused ? "" : "live-dot"}`}>
              <span className={`size-2 rounded-full ${p.paused ? "bg-amber" : "bg-live"}`} />
            </span>
            <span className="font-mono text-[10px] tracking-[0.18em]">{p.paused ? "ПАУЗА" : "СИМУЛЯЦИЯ ИДЁТ"}</span>
          </div>
          <SettingsMenu />
        </header>
        <main key={path} className="page-transition">{children}</main>
      </div>
    </div>
  );
}
