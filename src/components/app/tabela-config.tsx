import {
  CLASSE_CARTAO_TABELA,
  CLASSE_LINHA_TABELA,
  CLASSE_TD,
  CLASSE_TH,
} from "@/components/app/classes-tabela";

export function TabelaConfig({
  colunas,
  linhas,
  titulo,
  descricao,
}: {
  colunas: string[];
  linhas: string[][];
  titulo?: string;
  descricao?: string;
}) {
  return (
    <section className={CLASSE_CARTAO_TABELA}>
      {titulo ? (
        <header className="px-5 py-5">
          <h2 className="text-lg font-semibold text-[#102744]">{titulo}</h2>
          {descricao ? <p className="mt-1 text-sm text-zinc-500">{descricao}</p> : null}
        </header>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-zinc-50">
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna} className={CLASSE_TH}>
                  {coluna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, index) => (
              <tr key={`${linha[0]}-${index}`} className={CLASSE_LINHA_TABELA}>
                {linha.map((celula, celulaIndex) => (
                  <td
                    key={`${celula}-${celulaIndex}`}
                    className={`${CLASSE_TD} ${celulaIndex === 0 ? "font-medium text-[#102744]" : "text-zinc-700"}`}
                  >
                    {celula}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
