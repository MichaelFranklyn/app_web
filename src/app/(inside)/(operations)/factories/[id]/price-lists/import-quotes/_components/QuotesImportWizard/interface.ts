/** Posição de cada coluna do orçamento; null = ainda não encontrada. */
export interface QuoteColumns {
  sku: number | null;
  name: number | null;
  price: number | null;
}

/** Orçamento lido como planilha: o sistema ainda precisa achar as colunas. */
export interface QuoteGrid {
  headers: string[];
  rows: string[][];
}

export interface QuoteItem {
  sku: string;
  name: string;
  /** null = o orçamento não traz preço para esse produto. */
  price: number | null;
}

export interface QuoteFile {
  id: string;
  fileName: string;
  status: "reading" | "ready" | "error";
  error: string | null;
  /** null quando o servidor já devolveu os itens prontos (PDF com modelo). */
  grid: QuoteGrid | null;
  columns: QuoteColumns;
  items: QuoteItem[];
  /** Linhas com cara de produto que não deu para ler. */
  unreadable: string[];
  /** Nível comercial do orçamento inteiro; vazio até a pessoa escolher. */
  tierName: string;
  /** O nome do nível está sendo digitado, em vez de escolhido na lista. */
  isTypingTier: boolean;
}

/** Produto já cadastrado na fábrica: manda no nome e na embalagem. */
export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  unitPerPack: number;
}

export interface MergedRow {
  sku: string;
  name: string;
  isNew: boolean;
  unitPerPack: number;
  prices: { tierName: string; unitPrice: number }[];
}

export interface TierSummary {
  name: string;
  count: number;
  /** Produtos que têm preço em outro nível, mas não neste. */
  missing: number;
}

/** O mesmo produto, no mesmo nível, com preços diferentes nos orçamentos. */
export interface PriceConflict {
  key: string;
  sku: string;
  name: string;
  tierName: string;
  options: { price: number; fileName: string }[];
  selected: number;
}

export interface SkippedItem {
  sku: string;
  name: string;
  reason: string;
}

export interface MergedQuotes {
  rows: MergedRow[];
  tiers: TierSummary[];
  conflicts: PriceConflict[];
  skipped: SkippedItem[];
}

export type TargetMode = "add" | "new";
