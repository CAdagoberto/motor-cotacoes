function CampoSkeleton({ largo = false }: { largo?: boolean }) {
  return (
    <div className={`space-y-2 ${largo ? "sm:col-span-2" : ""}`}>
      <div className="h-4 w-24 animate-pulse rounded bg-zinc-200" />
      <div className="h-10 animate-pulse rounded-xl bg-zinc-100" />
    </div>
  );
}

export function CarregandoNegociacao() {
  return (
    <div
      aria-label="Carregando dados da negociação"
      aria-busy="true"
      className="mx-auto w-full max-w-6xl space-y-5"
    >
      <ol className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, indice) => (
          <li
            key={indice}
            className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3"
          >
            <div className="size-9 shrink-0 animate-pulse rounded-full bg-zinc-200" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-28 max-w-full animate-pulse rounded bg-zinc-200" />
              <div className="h-3 w-36 max-w-full animate-pulse rounded bg-zinc-100" />
            </div>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <div className="space-y-4">
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-200" />
            <div className="space-y-2 rounded-2xl bg-blue-50/70 p-4">
              <div className="h-4 w-64 max-w-full animate-pulse rounded bg-zinc-200" />
              <div className="flex gap-2">
                <div className="h-10 min-w-0 flex-1 animate-pulse rounded-xl bg-white" />
                <div className="h-10 w-24 shrink-0 animate-pulse rounded-xl bg-zinc-200" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoSkeleton />
              <CampoSkeleton />
              <CampoSkeleton largo />
            </div>
          </div>

          <div className="space-y-4">
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-200" />
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoSkeleton />
              <CampoSkeleton />
              <CampoSkeleton />
              <CampoSkeleton />
            </div>
          </div>

          <div className="space-y-4 border-t border-zinc-100 pt-5">
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-200" />
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoSkeleton />
              <CampoSkeleton />
              <CampoSkeleton />
              <CampoSkeleton />
              <CampoSkeleton />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-zinc-100 pt-5 sm:flex-row sm:justify-between">
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <div className="h-12 w-full animate-pulse rounded-xl bg-zinc-100 sm:w-36" />
              <div className="h-12 w-full animate-pulse rounded-xl bg-zinc-100 sm:w-40" />
            </div>
            <div className="h-12 w-full animate-pulse rounded-xl bg-zinc-200 sm:w-56" />
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:z-10 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
          <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="h-4 w-40 animate-pulse rounded bg-zinc-200" />
            <div className="mt-3 h-6 w-32 animate-pulse rounded bg-zinc-200" />
            <div className="mt-2 h-4 w-48 max-w-full animate-pulse rounded bg-zinc-100" />
            <div className="mt-5 space-y-3 border-t border-zinc-100 pt-4">
              {Array.from({ length: 4 }, (_, indice) => (
                <div key={indice} className="flex items-center justify-between gap-3">
                  <div className="h-4 w-24 animate-pulse rounded bg-zinc-100" />
                  <div className="h-4 w-20 animate-pulse rounded bg-zinc-200" />
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
            <div className="h-5 w-36 animate-pulse rounded bg-blue-100" />
            <div className="mt-2 h-4 w-full animate-pulse rounded bg-blue-100/80" />
            <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-blue-100/80" />
          </section>
        </aside>
      </div>
      <span className="sr-only">Carregando dados da negociação...</span>
    </div>
  );
}
