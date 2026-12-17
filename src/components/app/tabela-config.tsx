export function TabelaConfig({
  colunas,
  linhas,
}: {
  colunas: string[];
  linhas: string[][];
}) {
  return (
    <div>
      <section className="overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-500">
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna} className="px-4 py-3 font-medium">
                  {coluna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, index) => (
              <tr key={`${linha[0]}-${index}`} className="border-t border-zinc-100">
                {linha.map((celula, celulaIndex) => (
                  <td key={`${celula}-${celulaIndex}`} className="px-4 py-3 text-zinc-700">
                    {celula}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
