export function calcularValidade(data: string): string {
  const [year, month, day] = data.split("-").map(Number);
  const validade = new Date(Date.UTC(year, month - 1, day + 7));
  const yyyy = String(validade.getUTCFullYear());
  const mm = String(validade.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(validade.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
