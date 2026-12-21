/**
 * Prazo de fabricação — os dias que a peça leva para ficar pronta.
 *
 * Parte do catálogo é de fabricação própria: a peça é produzida depois da
 * venda e só então despachada. A transportadora não sabe disso — o prazo que
 * ela cota começa na postagem. Este número é o que falta para a promessa feita
 * ao cliente ser verdadeira: prazo de entrega = fabricação + transporte.
 *
 * Mora num arquivo próprio porque três lugares precisam da mesma regra — a
 * cotação (pricing.ts), a saída do catálogo (store.ts) e a entrada pelo ERP
 * (erp-produtos.ts) — e pricing.ts já importa store.ts: colocá-la em qualquer
 * um dos dois criaria uma importação circular.
 */

/** Teto do prazo de fabricação: um ano. Acima disso é erro de digitação. */
export const FABRICACAO_MAX_DIAS = 365;

/**
 * Dias de fabricação de UM produto, lidos da linha do banco.
 *
 * Tolera o que vier: coluna ausente (banco ainda não migrado), nulo, texto,
 * negativo. Tudo isso vira 0 — pronta entrega —, que é o comportamento de
 * antes de o campo existir. Um prazo estranho nunca pode derrubar a cotação.
 */
export function diasDeFabricacao(linha: Record<string, unknown> | undefined): number {
  const n = Math.trunc(Number(linha?.production_days ?? 0));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, FABRICACAO_MAX_DIAS);
}

/**
 * Prazo de fabricação de um CARRINHO: o maior entre as peças, não a soma.
 *
 * As peças são produzidas em paralelo e seguem na mesma caixa — o pedido sai
 * quando a mais demorada fica pronta. Somar faria duas peças de 5 dias
 * prometerem 10, e a loja perderia venda por um prazo que ela não pratica.
 */
export function fabricacaoDoCarrinho(dias: Iterable<number>): number {
  let maior = 0;
  for (const d of dias) if (d > maior) maior = d;
  return maior;
}

/**
 * VENDA SOB ENCOMENDA.
 *
 * A loja fabrica parte do catálogo. A regra da lojista, com a chave ligada:
 *
 *   - há saldo para a quantidade pedida → sai na hora, sem prazo de fabricação;
 *   - a quantidade passa do saldo (ou o saldo é zero) → o produto CONTINUA à
 *     venda, e o pedido inteiro leva o prazo de fabricação.
 *
 * "Inteiro" foi escolha dela: num pedido de 5 com 3 prontas, as 5 seguem
 * juntas quando as 2 que faltam ficarem prontas. Dividir a entrega seria dois
 * fretes e duas etiquetas para um pedido que pagou um.
 *
 * Só vale para produto COM prazo de fabricação cadastrado. Peça comprada
 * pronta de fornecedor não tem prazo, e sem saldo continua indisponível — a
 * loja não tem como prometer o que não fabrica.
 *
 * Com a chave DESLIGADA nada muda: sem saldo não vende, e o prazo de
 * fabricação é somado sempre. É o comportamento de antes, e é o padrão.
 */
export function podeEncomendar(
  linha: Record<string, unknown> | undefined,
  encomenda: boolean,
): boolean {
  return encomenda && diasDeFabricacao(linha) > 0;
}

/** Dias de fabricação que valem para ESTA quantidade desta peça. */
export function fabricacaoDoItem(
  linha: Record<string, unknown> | undefined,
  quantidade: number,
  encomenda: boolean,
): number {
  const dias = diasDeFabricacao(linha);
  if (dias === 0 || !encomenda) return dias;
  const saldo = Number(linha?.stock) || 0;
  return quantidade > saldo ? dias : 0;
}

/** Teto de unidades por item num pedido sob encomenda. */
export const ENCOMENDA_MAX_POR_ITEM = 20;
