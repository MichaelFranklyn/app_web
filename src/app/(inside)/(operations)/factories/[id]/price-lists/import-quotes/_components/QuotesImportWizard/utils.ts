import { toIsoDate } from "@/utils/format/date";
import { parseNumber } from "@/utils/import/columns";
import { normalizeLabel } from "@/utils/import/similarity";

import {
  CatalogProduct,
  MergedQuotes,
  MergedRow,
  PriceConflict,
  QuoteColumns,
  QuoteFile,
  QuoteGrid,
  QuoteItem,
  SkippedItem,
  TargetMode,
} from "./interface";

/** Limites do servidor: uma linha acima deles recusaria a importação inteira. */
const SKU_MAX_LENGTH = 100;
const NAME_MAX_LENGTH = 255;

export const EMPTY_COLUMNS: QuoteColumns = {
  sku: null,
  name: null,
  price: null,
};

const SKU_HEADER = /\b(codigo|cod|sku|ref|referencia)\b/;
const NOT_SKU = /\b(barras?|ean|gtin|ncm|cliente)\b/;
const NAME_HEADERS = [
  /\bdescricao\b/,
  /\bproduto\b/,
  /\bnome\b/,
  /\bmercadoria\b/,
];
const NOT_NAME = /\b(codigo|cod|sku|ref|cliente|qtde?|quantidade)\b/;
// Do mais certo para o mais genérico: o preço de uma peça, nunca o da linha.
const PRICE_HEADERS = [/unit/, /preco/, /\b(valor|vlr|vl)\b/];
const NOT_PRICE =
  /total|subtotal|\b(ipi|icms|st|frete|desconto|desc|qtde?|quantidade)\b/;

const parsePrice = (value: string | null | undefined): number | null => {
  const price = parseNumber(value ?? "");
  return Number.isFinite(price) && price > 0 ? price : null;
};

/**
 * Acha código, produto e preço pelo título das colunas. O palpite do pedido
 * não serve aqui: ele exige quantidade e aceita "Valor total" como preço, o
 * que gravaria a tabela com o valor da linha inteira.
 */
export const guessQuoteColumns = ({
  headers,
  rows,
}: QuoteGrid): QuoteColumns => {
  const labels = headers.map((h) => normalizeLabel(h).replace(/[._]/g, " "));
  const find = (matches: (label: string, index: number) => boolean) => {
    const index = labels.findIndex(matches);
    return index === -1 ? null : index;
  };
  const firstOf = (
    patterns: RegExp[],
    accepts: (label: string, index: number) => boolean
  ) => {
    for (const pattern of patterns) {
      const index = find((l, i) => pattern.test(l) && accepts(l, i));
      if (index !== null) return index;
    }
    return null;
  };
  const hasPrices = (index: number) =>
    rows.some((row) => parsePrice(row[index]) !== null);

  return {
    sku: find((l) => SKU_HEADER.test(l) && !NOT_SKU.test(l)),
    name: firstOf(NAME_HEADERS, (l) => !NOT_NAME.test(l)),
    price: firstOf(PRICE_HEADERS, (l, i) => !NOT_PRICE.test(l) && hasPrices(i)),
  };
};

/** Sem código ou sem preço não há o que importar. O nome pode vir do cadastro. */
export const hasRequiredColumns = ({ sku, price }: QuoteColumns): boolean =>
  sku !== null && price !== null;

export const itemsFromGrid = (
  { rows }: QuoteGrid,
  columns: QuoteColumns
): QuoteItem[] => {
  if (!hasRequiredColumns(columns)) return [];
  const cell = (row: string[], index: number | null) =>
    index === null ? "" : String(row[index] ?? "").trim();
  return rows
    .map((row) => ({
      sku: cell(row, columns.sku),
      name: cell(row, columns.name),
      price: parsePrice(cell(row, columns.price)),
    }))
    .filter((item) => item.sku || item.name || item.price !== null);
};

export const itemsFromExtraction = (
  items: { sku: string; name: string | null; unitPrice: string | null }[]
): QuoteItem[] =>
  items.map((item) => ({
    sku: item.sku.trim(),
    name: item.name?.trim() ?? "",
    price: parsePrice(item.unitPrice),
  }));

/** Quantos produtos do orçamento têm código e preço. */
export const countPriced = (items: QuoteItem[]): number =>
  new Set(items.filter((i) => i.sku && i.price !== null).map((i) => i.sku))
    .size;

export const tierKey = (name: string): string => normalizeLabel(name);

interface PriceEntry {
  price: number;
  fileName: string;
}

interface ProductDraft {
  name: string;
  /** Preços por nível, na ordem dos arquivos. */
  tiers: Map<string, PriceEntry[]>;
}

/**
 * Junta os orçamentos numa tabela só: um produto por código, um preço por
 * nível. Quando dois orçamentos do mesmo nível discordam, vale o último
 * enviado, e a divergência volta em `conflicts` para a pessoa decidir.
 */
export const mergeQuotes = (
  files: Pick<QuoteFile, "fileName" | "tierName" | "items">[],
  products: CatalogProduct[],
  choices: Record<string, number>
): MergedQuotes => {
  const catalog = new Map(products.map((p) => [p.sku.trim(), p]));
  const tierNames = new Map<string, string>();
  const drafts = new Map<string, ProductDraft>();
  const skipped: SkippedItem[] = [];
  const priceless: { sku: string; name: string; tier: string }[] = [];

  for (const file of files) {
    const tier = tierKey(file.tierName);
    if (!tierNames.has(tier)) tierNames.set(tier, file.tierName.trim());

    for (const { sku, name, price } of file.items) {
      if (!sku) {
        skipped.push({ sku, name, reason: "sem código" });
        continue;
      }
      if (sku.length > SKU_MAX_LENGTH) {
        skipped.push({ sku, name, reason: "código longo demais" });
        continue;
      }
      if (price === null) {
        priceless.push({ sku, name, tier });
        continue;
      }
      const draft: ProductDraft = drafts.get(sku) ?? {
        name: "",
        tiers: new Map(),
      };
      draft.name ||= name;
      const entries = draft.tiers.get(tier) ?? [];
      // Preço repetido sai da posição antiga: o último enviado fica no fim.
      draft.tiers.set(tier, [
        ...entries.filter((e) => e.price !== price),
        { price, fileName: file.fileName },
      ]);
      drafts.set(sku, draft);
    }
  }

  // Avisado uma vez, e só se nenhum outro orçamento do nível trouxe o preço.
  const warned = new Set<string>();
  for (const { sku, name, tier } of priceless) {
    const key = `${sku}|${tier}`;
    const draft = drafts.get(sku);
    if (draft && !draft.name) draft.name = name;
    if (warned.has(key) || draft?.tiers.has(tier)) continue;
    warned.add(key);
    skipped.push({
      sku,
      name: catalog.get(sku)?.name ?? name,
      reason: `sem preço no nível ${tierNames.get(tier)}`,
    });
  }

  const rows: MergedRow[] = [];
  const conflicts: PriceConflict[] = [];
  for (const [sku, draft] of drafts) {
    const product = catalog.get(sku);
    const name = (product?.name ?? draft.name).slice(0, NAME_MAX_LENGTH);
    if (!name) {
      skipped.push({
        sku,
        name: "",
        reason: "sem nome no orçamento e ainda não cadastrado",
      });
      continue;
    }
    const prices = [...draft.tiers].map(([tier, options]) => {
      const tierName = tierNames.get(tier) ?? "";
      const key = `${sku}|${tier}`;
      const chosen = options.find((o) => o.price === choices[key]);
      const unitPrice = (chosen ?? options[options.length - 1]).price;
      if (options.length > 1) {
        conflicts.push({
          key,
          sku,
          name,
          tierName,
          options,
          selected: unitPrice,
        });
      }
      return { tierName, unitPrice };
    });
    rows.push({
      sku,
      name,
      isNew: !product,
      unitPerPack: product?.unitPerPack ?? 1,
      prices,
    });
  }

  const tiers = [...tierNames.values()].map((name) => {
    const count = rows.filter((r) =>
      r.prices.some((p) => p.tierName === name)
    ).length;
    return { name, count, missing: rows.length - count };
  });

  return { rows, tiers, conflicts, skipped };
};

interface BuildQuotesInputArgs {
  companyFactoryId: string;
  merged: MergedQuotes;
  pricesPerUnit: boolean;
  mode: TargetMode;
  target: { id: string; name: string } | null;
  listName: string;
  region: string;
  validFrom: Date;
  validUntil: Date | null;
}

/** Todos os orçamentos seguem numa importação só, um preço por nível. */
export const buildQuotesInput = ({
  companyFactoryId,
  merged,
  pricesPerUnit,
  mode,
  target,
  listName,
  region,
  validFrom,
  validUntil,
}: BuildQuotesInputArgs) => {
  const addTo = mode === "add" ? target : null;
  return {
    companyFactoryId,
    listName: addTo ? addTo.name : listName.trim(),
    region: addTo ? "" : region.trim(),
    validFrom: toIsoDate(validFrom),
    validUntil: !addTo && validUntil ? toIsoDate(validUntil) : null,
    tiers: merged.tiers.filter((t) => t.count > 0).map((t) => t.name),
    importIpi: false,
    pricesPerUnit,
    addToPriceListId: addTo?.id ?? null,
    rows: merged.rows.map(({ sku, name, isNew, unitPerPack, prices }) => ({
      sku,
      name,
      unitPerPack,
      // O orçamento não diz quantas unidades vêm na embalagem.
      packDefaulted: isNew,
      prices,
    })),
  };
};

/** Produtos cadastrados que nenhum orçamento trouxe: talvez falte um arquivo. */
export const countMissingFromCatalog = (
  rows: Pick<MergedRow, "sku">[],
  products: CatalogProduct[]
): number => {
  const quoted = new Set(rows.map((row) => row.sku));
  return products.filter((product) => !quoted.has(product.sku.trim())).length;
};
