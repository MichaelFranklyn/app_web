/** Enum `OrderPdfTeachField` do backend, pelo NOME. */
export type PdfTeachField =
  | "ORDER_NUMBER"
  | "ORDER_DATE"
  | "CLIENT_DOCUMENT"
  | "CLIENT_CODE"
  | "PAYMENT_TERMS"
  | "INVOICE_NUMBER"
  | "ITEM_QUANTITY"
  | "ITEM_PRICE"
  | "ITEM_GROSS_PRICE"
  | "ITEMS_TOTAL"
  | "IPI_TOTAL"
  | "ORDER_TOTAL";

/** Uma palavra com número na página, em pontos do PDF (origem no topo). */
export interface PdfPageWord {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface PdfFilePage {
  /** A partir de 0. */
  page: number;
  pageCount: number;
  width: number;
  height: number;
  /** data URL da página renderizada. */
  image: string;
  words: PdfPageWord[];
}

/** A palavra que a pessoa apontou para um campo. */
export interface PdfTeachMark {
  page: number;
  word: PdfPageWord;
}

/** Por campo: a palavra apontada, `null` ("não tem neste PDF") ou nada ainda. */
export type PdfTeachMarks = Partial<Record<PdfTeachField, PdfTeachMark | null>>;

/** O preço clicado, para perguntar se ele já tem os impostos somados. */
export interface PdfPriceCheck {
  /** O valor clicado, como está no PDF. */
  sample: string;
  /** O título da coluna ("+IPI+ST"), se há. */
  label: string | null;
  labelHasTaxes: boolean;
  /** A coluna sem imposto da mesma linha ("Vl Un.") e o valor dela, se há. */
  netLabel: string | null;
  netValue: string | null;
}

/** A pergunta depois do clique no preço: a resposta "Sim" diz que tem impostos. */
export interface PdfPriceQuestion {
  text: string;
  yes: string;
  no: string;
  /** Oferece a coluna sem imposto: no "Sim", o clicado é o preço com impostos. */
  offersNetColumn?: boolean;
}

export interface PdfTeachResult {
  learned: PdfTeachField[];
  missed: PdfTeachField[];
  pricedItems: number;
  rereadFiles: number;
}

/** O que a leitura tem hoje para o campo, e se isso merece desconfiança. */
export interface PdfTeachReading {
  /** Nulo: a leitura não achou o campo. */
  value: string | null;
  isSuspect: boolean;
  /** O que dizer quando não achou, se não for "O sistema não achou". */
  missing?: string;
}

interface Payload<T> {
  status: boolean;
  message: string;
  data: T | null;
}

export interface PdfFilePageResponse {
  orderPdfImportFilePage: Payload<PdfFilePage>;
}

export interface PdfPriceCheckResponse {
  orderPdfImportPriceCheck: Payload<PdfPriceCheck>;
}

export interface TeachPdfImportFileResponse {
  teachOrderPdfImportFile: Payload<PdfTeachResult>;
}
