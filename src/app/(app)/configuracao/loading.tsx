export default function ConfiguracaoLoading() {
  return (
    <div
      aria-label="Carregando configurações"
      aria-busy="true"
      className="space-y-4"
    >
      <div className="space-y-2">
        <div className="h-8 w-56 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-zinc-100" />
      </div>
      <section className="overflow-hidden rounded-3xl bg-white shadow-sm">
        <div className="grid grid-cols-3 gap-4 bg-zinc-50 px-4 py-3">
          {[0, 1, 2].map((coluna) => (
            <div key={coluna} className="h-4 w-24 max-w-full animate-pulse rounded bg-zinc-200" />
          ))}
        </div>
        <div className="divide-y divide-zinc-100">
          {Array.from({ length: 5 }, (_, linha) => (
            <div key={linha} className="grid grid-cols-3 gap-4 px-4 py-4">
              {[0, 1, 2].map((coluna) => (
                <div
                  key={coluna}
                  className="h-4 w-32 max-w-full animate-pulse rounded bg-zinc-100"
                />
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
