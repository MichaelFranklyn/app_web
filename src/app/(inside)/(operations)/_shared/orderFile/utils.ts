import { ColumnChoice } from "@/utils/import/columns";
import { WorkbookData } from "@/utils/import/reader";

export const NONE: ColumnChoice = { kind: "none" };

// Palavras que denunciam a aba do PEDIDO (vs. tabela de preço/base/ajustes).
const ORDER_SHEET_HINTS = [
  "pedido",
  "order",
  "ficha",
  "orçamento",
  "orcamento",
];

/**
 * Aba onde está o pedido num Excel com várias abas. Ao contrário da tabela de
 * preço (a maior), o pedido costuma ser uma aba curta chamada "PEDIDO"/"Ficha".
 * Prioriza o nome; sem casar, cai para a 1ª aba não vazia (nunca a maior, que
 * costuma ser o catálogo "Base"). Retorna null se o workbook não tem aba útil.
 */
export const guessOrderSheet = (workbook: WorkbookData): string | null => {
  const named = workbook.sheetNames.find((name) =>
    ORDER_SHEET_HINTS.some((hint) => name.toLowerCase().includes(hint))
  );
  if (named) return named;
  return (
    workbook.sheetNames.find(
      (name) => (workbook.sheets[name]?.length ?? 0) > 0
    ) ?? null
  );
};
