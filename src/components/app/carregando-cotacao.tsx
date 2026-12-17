export function CarregandoCotacao() {
  return (
    <div
      aria-label="Carregando cotação"
      aria-busy="true"
      className="mx-auto w-full max-w-5xl space-y-4"
    >
      <div className="space-y-2">
        <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
        <div className="h-8 w-48 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-zinc-100" />
      </div>
      <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="h-20 animate-pulse bg-[#102744]/80" />
        <div className="grid gap-5 border-b border-zinc-200 px-5 py-5 sm:grid-cols-2 sm:px-6">
          {Array.from({ length: 4 }, (_, campo) => (
            <div key={campo} className="space-y-2">
              <div className="h-3 w-20 animate-pulse rounded bg-zinc-100" />
              <div className="h-5 w-40 max-w-full animate-pulse rounded bg-zinc-200" />
            </div>
          ))}
        </div>
        <div className="space-y-3 border-b border-zinc-200 px-5 py-5 sm:px-6">
          <div className="h-3 w-28 animate-pulse rounded bg-zinc-100" />
          <div className="h-8 w-36 animate-pulse rounded bg-zinc-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, campo) => (
              <div key={campo} className="h-12 animate-pulse rounded bg-zinc-100" />
            ))}
          </div>
        </div>
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="h-5 w-36 animate-pulse rounded bg-zinc-200" />
          <div className="h-11 animate-pulse rounded-lg bg-zinc-100" />
          <div className="h-11 animate-pulse rounded-lg bg-zinc-100" />
        </div>
      </article>
    </div>
  );
}
