type Props = { title: string; reference: string; observe: string; mechanism: string; limits: string };

export function ExperimentGuide({ title, reference, observe, mechanism, limits }: Props) {
  const items = [
    { label: "С чем сравниваем", text: reference },
    { label: "Что наблюдать", text: observe },
    { label: "Почему это происходит", text: mechanism },
    { label: "Границы модели", text: limits },
  ];
  return (
    <section className="rounded-2xl border border-glass-border bg-card/35 p-5 sm:p-6 space-y-4">
      <div><div className="label-caps text-primary">Разбор эксперимента</div><h3 className="mt-2 font-display text-xl font-semibold">{title}</h3></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item, index) => <div key={item.label} className="rounded-xl border border-glass-border/70 bg-background/35 p-4">
          <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs font-mono text-primary">0{index + 1}</span><h4 className="text-sm font-semibold text-foreground">{item.label}</h4></div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
        </div>)}
      </div>
    </section>
  );
}
