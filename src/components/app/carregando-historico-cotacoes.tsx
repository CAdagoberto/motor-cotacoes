export function CarregandoHistoricoCotacoes() {
  return (
    <section
      aria-label="Carregando cotações"
      aria-busy="true"
      className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
    >
      <div className="space-y-2 px-5 py-5">
        <div className="h-6 w-48 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-56 animate-pulse rounded bg-zinc-100" />
      </div>
      <div className="grid gap-3 border-y border-zinc-100 bg-zinc-50 px-5 py-4 sm:grid-cols-3">
        {[0, 1, 2].map((filtro) => (
          <div key={filtro} className="h-10 animate-pulse rounded-xl bg-zinc-200" />
        ))}
      </div>
      <div className="divide-y divide-zinc-100">
        {Array.from({ length: 6 }, (_, linha) => (
          <div key={linha} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="h-4 w-28 animate-pulse rounded bg-zinc-200" />
            <div className="hidden h-4 w-40 animate-pulse rounded bg-zinc-100 sm:block" />
            <div className="h-4 w-48 max-w-[40%] animate-pulse rounded bg-zinc-100" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-zinc-100" />
          </div>
        ))}
      </div>
    </section>
  );
}
