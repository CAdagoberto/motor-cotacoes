export default function CotacoesLoading() {
  return (
    <div
      aria-label="Carregando cotação"
      aria-busy="true"
      className="space-y-4"
    >
      <div className="space-y-2">
        <div className="h-8 w-64 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-zinc-100" />
      </div>
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <div className="h-6 w-40 animate-pulse rounded bg-zinc-200" />
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, linha) => (
            <div
              key={linha}
              className="flex items-center justify-between gap-4 border-t border-zinc-100 py-4"
            >
              <div className="h-4 w-48 max-w-full animate-pulse rounded bg-zinc-100" />
              <div className="h-4 w-24 animate-pulse rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
