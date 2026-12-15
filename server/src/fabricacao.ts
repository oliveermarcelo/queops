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
