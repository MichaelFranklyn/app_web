import { NONE } from "@/app/(inside)/(operations)/_shared/orderFile/utils";
import { maskCurrency } from "@/utils/format/masks";
import {
  ColumnChoice,
  parseNumber,
  valueForChoice,
} from "@/utils/import/columns";

import { ExtractedItem, Mapping, ReviewRow } from "./interface";

export { fileToBase64 } from "@/utils/file";
export {
  guessOrderSheet,
  NONE,
} from "@/app/(inside)/(operations)/_shared/orderFile/utils";

/** Linha normalizada a enviar para o preview de importação. */
export interface ImportRow {
  sku: string;
  quantity: number;
  unitPrice: number | null;
  /** Alíquota de IPI (%) lida da coluna mapeada; 0 quando não há coluna/valor. */
  ipiRate: number;
  /**
   * Desconto combinado, em %. Só a ficha de pedido traz — o arquivo da fábrica
   * já vem com o desconto embutido no preço. Vira reais na confirmação, quando
   * o preço do item já foi recalculado pelo catálogo do dia.
   */
  discountPercent?: number;
}

// "3,25%" / "3.25" / "---" → número (0 quando não numérico). O parseNumber já
// lida com vírgula decimal; aqui só removemos o "%" antes.
export const parseIpiRate = (raw: string): number => {
  const n = parseNumber(String(raw ?? "").replace("%", ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Só linhas com SKU e quantidade positiva viram item; o resto é descartado.
const isValidRow = (row: ImportRow): boolean =>
  row.sku !== "" && Number.isFinite(row.quantity) && row.quantity > 0;

/** Linhas a importar a partir da planilha mapeada (Excel/CSV). */
export const rowsFromSheet = (
  sheet: { rows: string[][] } | null,
  mapping: Mapping
): ImportRow[] => {
  if (!sheet) return [];
  return sheet.rows
    .map((cells) => {
      const priceRaw =
        mapping.unitPrice.kind === "none"
          ? NaN
          : parseNumber(valueForChoice(mapping.unitPrice, cells));
      return {
        sku: valueForChoice(mapping.sku, cells).trim(),
        quantity: parseNumber(valueForChoice(mapping.quantity, cells)),
        unitPrice: Number.isFinite(priceRaw) ? priceRaw : null,
        ipiRate:
          mapping.ipiRate.kind === "none"
            ? 0
            : parseIpiRate(valueForChoice(mapping.ipiRate, cells)),
      };
    })
    .filter(isValidRow);
};

/** Linhas a importar a partir dos itens já extraídos pelo modelo da fábrica. */
export const rowsFromItems = (items: ExtractedItem[]): ImportRow[] =>
  items
    .map((it) => {
      const price = it.unitPrice != null ? parseNumber(it.unitPrice) : null;
      return {
        sku: it.sku.trim(),
        quantity: parseNumber(it.quantity),
        unitPrice: price != null && Number.isFinite(price) ? price : null,
        ipiRate: it.ipiRate != null ? parseIpiRate(it.ipiRate) : 0,
      };
    })
    .filter(isValidRow);

/** Palpite de coluna por palavra-chave no cabeçalho (SKU, quantidade, preço). */
export const guessMapping = (headers: string[]): Mapping => {
  const find = (...hints: string[]): ColumnChoice => {
    for (const hint of hints) {
      const idx = headers.findIndex((h) => h.toLowerCase().includes(hint));
      if (idx >= 0) return { kind: "column", index: idx };
    }
    return NONE;
  };
  // Quando há "QUANT. DE EMBALAGEM" e "QUANTIDADE TOTAL" (planilha do PADRÃO
  // FORTE), o pedido quer a TOTAL (unidades) — prefere a coluna que tem
  // "quant/qtd" E "total" antes do palpite genérico (que pegaria a de embalagem).
  const totalQtyIdx = headers.findIndex((h) => {
    const l = h.toLowerCase();
    return (l.includes("quant") || l.includes("qtd")) && l.includes("total");
  });
  const quantity: ColumnChoice =
    totalQtyIdx >= 0
      ? { kind: "column", index: totalQtyIdx }
      : find("qtd", "quant", "qtde", "qt");
  return {
    sku: find("sku", "código", "codigo", "cod", "ref"),
    quantity,
    unitPrice: find("preço", "preco", "valor", "unit"),
    ipiRate: find("ipi", "alíq", "aliq"),
  };
};

// Preço vindo do backend ("13.23") → máscara BRL digitável ("13,23"). parseNumber
// continua lendo o valor mascarado na hora de confirmar.
export const toMoneyMask = (value: string | null | undefined): string => {
  if (!value) return "";
  const n = parseNumber(String(value));
  return Number.isFinite(n) ? maskCurrency(n.toFixed(2)) : "";
};

// O preço digitado difere do preço de tabela do nível? (> 1 centavo = desconto
// ou ajuste manual — a revisão mostra a referência da tabela sob o campo).
export const tierPriceDiffers = (
  masked: string,
  tierPrice: string | undefined
): boolean => {
  if (!tierPrice) return false;
  const typed = parseNumber(masked);
  const table = parseNumber(String(tierPrice));
  if (!Number.isFinite(typed) || !Number.isFinite(table)) return false;
  return Math.abs(typed - table) > 0.01;
};

// A linha ainda está como o backend sugeriu? A mensagem dele só vale nesse caso:
// trocado o nível ou o preço, ela descreveria uma escolha que não existe mais.
export const isRowAsSuggested = (row: ReviewRow): boolean =>
  row.tierId === row.candidate.tierId &&
  row.unitPrice === toMoneyMask(row.candidate.unitPrice);

// 90 é o código do backend para "arquivo sem preço, usamos o da tabela".
const NO_PRICE_IN_FILE = 90;

/**
 * O que a conferência do preço achou, em palavras. Substitui a "confiança" em %,
 * que era um código fixo (70 para QUALQUER diferença, de 1% ou de 40%) e parecia
 * uma medida. Calculado sobre o que está na tela: trocar o nível ou o preço muda
 * o aviso na hora.
 */
export const priceCheck = (
  row: ReviewRow
): { label: string; tone: "green" | "amber" | "red" } => {
  const c = row.candidate;
  if (!c.productId) return { label: "Produto não encontrado", tone: "red" };

  const tierPrice = c.tierOptions.find(
    (o) => o.tierId === row.tierId
  )?.unitPrice;
  const table = parseNumber(String(tierPrice ?? ""));
  if (!tierPrice || !(table > 0))
    return { label: "Sem preço na tabela", tone: "amber" };

  if (Number(c.confidence) === NO_PRICE_IN_FILE && isRowAsSuggested(row))
    return { label: "Preço da tabela", tone: "green" };

  const typed = parseNumber(row.unitPrice);
  if (!(typed > 0)) return { label: "Informe o preço", tone: "amber" };
  if (!tierPriceDiffers(row.unitPrice, tierPrice))
    return { label: "Preço confere", tone: "green" };

  const percent = Math.round((Math.abs(typed - table) / table) * 100);
  const amount = percent < 1 ? "Menos de 1%" : `${percent}%`;
  return {
    label: `${amount} ${typed < table ? "abaixo" : "acima"} da tabela`,
    tone: "amber",
  };
};

/**
 * Desconto combinado em % → valor em reais da linha inteira.
 *
 * O banco guarda o desconto em REAIS (`subtotal = quantidade × preço −
 * desconto`), e o vendedor negocia em porcentagem. A conversão só pode
 * acontecer depois de o preço ser recalculado: aplicar o percentual sobre o
 * preço da planilha daria um desconto que não corresponde ao item gravado.
 */
export const percentToAmount = (
  percent: number | undefined,
  quantity: number,
  unitPrice: number
): number => {
  if (!percent || percent <= 0) return 0;
  return Number(((quantity * unitPrice * percent) / 100).toFixed(4));
};
