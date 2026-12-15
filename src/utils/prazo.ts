/**
 * Texto de prazo, num lugar só.
 *
 * "1 dia útil" / "5 dias úteis" aparecia montado à mão em cada tela. Com o
 * prazo de fabricação entrando na página do produto, na sacola e no checkout,
 * seriam mais três cópias da mesma concordância — e bastaria uma ficar para
 * trás para a loja escrever "1 dias úteis".
 */
export function diasUteis(n: number): string {
  return `${n} ${n === 1 ? 'dia útil' : 'dias úteis'}`;
}

/** Dias de fabricação de um produto: inteiro, nunca negativo. Ausente = 0. */
export function diasDeFabricacao(p: { productionDays?: number } | undefined): number {
  const n = Math.trunc(Number(p?.productionDays ?? 0));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
