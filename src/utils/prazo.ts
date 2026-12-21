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

/**
 * VENDA SOB ENCOMENDA — a mesma regra do servidor (server/src/fabricacao.ts).
 *
 * Com a chave ligada, peça que a loja fabrica continua à venda sem saldo, e o
 * prazo de fabricação só vale quando a quantidade pedida passa do estoque —
 * aí vale para o pedido inteiro. Com a chave desligada, o prazo é somado
 * sempre e sem saldo não vende, como era.
 *
 * A vitrine repete a conta só para AVISAR antes do checkout. Quem decide o
 * prazo do pedido é o servidor.
 */
type PecaComSaldo = { productionDays?: number; stock?: number } | undefined;

export function podeEncomendar(p: PecaComSaldo, encomenda: boolean): boolean {
  return encomenda && diasDeFabricacao(p) > 0;
}

/** Dá para comprar: tem saldo, ou é fabricada e a loja vende sob encomenda. */
export function disponivel(p: PecaComSaldo, encomenda: boolean): boolean {
  return (p?.stock ?? 0) > 0 || podeEncomendar(p, encomenda);
}

/** Dias de fabricação que valem para esta quantidade desta peça. */
export function fabricacaoPara(p: PecaComSaldo, quantidade: number, encomenda: boolean): number {
  const dias = diasDeFabricacao(p);
  if (dias === 0 || !encomenda) return dias;
  return quantidade > (p?.stock ?? 0) ? dias : 0;
}
