/**
 * Comparação de texto para a busca da loja.
 *
 * "piramide", "Pirâmide" e "PIRAMIDE" têm que dar o mesmo resultado. Quem
 * digita no celular quase nunca põe o acento, e todos os nomes do catálogo
 * usam "Pirâmide": comparando letra a letra, a busca sem acento não achava
 * nada e a loja parecia vazia.
 */

/** Minúsculas, sem acento e sem espaço sobrando. */
export function semAcento(texto: string | null | undefined): string {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * O texto contém TODAS as palavras do termo, em qualquer ordem?
 *
 * "piramide cobre" acha "Pirâmide de Cobre 15 cm": exigir a frase inteira,
 * na ordem, faria a busca falhar por causa de um "de" no meio.
 */
export function contemTermo(texto: string, termo: string): boolean {
  const palavras = semAcento(termo).split(' ').filter(Boolean);
  if (palavras.length === 0) return true;
  const alvo = semAcento(texto);
  return palavras.every((p) => alvo.includes(p));
}
