/** Leitura do PDF em andamento: o arquivo subindo, ou o servidor lendo. */
export type ReadingPhase = "upload" | "read";

/** Item já estruturado por uma receita (quando a fábrica tem modelo de pedido). */
export interface ExtractedItem {
  sku: string;
  name: string | null;
  quantity: string;
  unitPrice: string | null;
  /** Alíquota de IPI do item (%), quando o pedido traz a coluna; null se não houver. */
  ipiRate: string | null;
}

export interface ExtractOrderFileResponse {
  extractOrderFile: {
    status: boolean;
    message: string;
    data: {
      fileType: string;
      rows: string[][];
      items: ExtractedItem[] | null;
      /** Linhas com cara de item que o backend não conseguiu ler (PDF). */
      unreadableRows: string[] | null;
    } | null;
  };
}
