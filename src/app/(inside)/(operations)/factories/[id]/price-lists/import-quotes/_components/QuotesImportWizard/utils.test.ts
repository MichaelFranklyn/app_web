import { describe, expect, it } from "vitest";

import { CatalogProduct, QuoteItem } from "./interface";
import {
  buildQuotesInput,
  countMissingFromCatalog,
  guessQuoteColumns,
  itemsFromGrid,
  mergeQuotes,
} from "./utils";

const item = (sku: string, price: number | null, name = `Produto ${sku}`) => ({
  sku,
  name,
  price,
});
const quote = (fileName: string, tierName: string, items: QuoteItem[]) => ({
  fileName,
  tierName,
  items,
});
const product = (sku: string, unitPerPack = 1): CatalogProduct => ({
  id: sku,
  sku,
  name: `Cadastro ${sku}`,
  unitPerPack,
});

describe("guessQuoteColumns", () => {
  it("usa o preço unitário, nunca o total da linha", () => {
    const grid = {
      headers: ["Código", "Descrição", "Qtd", "Valor Total", "Valor Unit."],
      rows: [["A1", "Balde", "10", "100,00", "10,00"]],
    };
    const columns = guessQuoteColumns(grid);
    expect(columns).toEqual({ sku: 0, name: 1, price: 4 });
    expect(itemsFromGrid(grid, columns)).toEqual([
      { sku: "A1", name: "Balde", price: 10 },
    ]);
  });

  it("não aceita o total quando é a única coluna de valor", () => {
    const grid = {
      headers: ["Código", "Produto", "Total"],
      rows: [["A1", "Balde", "100,00"]],
    };
    expect(guessQuoteColumns(grid).price).toBeNull();
  });
});

describe("mergeQuotes", () => {
  it("soma arquivos do mesmo nível e separa níveis diferentes", () => {
    const { rows, tiers, conflicts } = mergeQuotes(
      [
        quote("1.xlsx", "Ouro", [item("A", 10)]),
        quote("2.xlsx", "ouro", [item("B", 20)]),
        quote("3.xlsx", "Prata", [item("A", 12)]),
      ],
      [product("A", 6)],
      {}
    );
    expect(rows).toEqual([
      {
        sku: "A",
        name: "Cadastro A",
        isNew: false,
        unitPerPack: 6,
        prices: [
          { tierName: "Ouro", unitPrice: 10 },
          { tierName: "Prata", unitPrice: 12 },
        ],
      },
      {
        sku: "B",
        name: "Produto B",
        isNew: true,
        unitPerPack: 1,
        prices: [{ tierName: "Ouro", unitPrice: 20 }],
      },
    ]);
    expect(tiers).toEqual([
      { name: "Ouro", count: 2, missing: 0 },
      { name: "Prata", count: 1, missing: 1 },
    ]);
    expect(conflicts).toEqual([]);
  });

  it("no preço divergente vale o último arquivo, até a pessoa escolher", () => {
    const files = [
      quote("1.xlsx", "Ouro", [item("A", 10)]),
      quote("2.xlsx", "Ouro", [item("A", 11)]),
    ];
    const first = mergeQuotes(files, [], {});
    expect(first.conflicts).toHaveLength(1);
    expect(first.rows[0].prices[0].unitPrice).toBe(11);

    const chosen = mergeQuotes(files, [], { [first.conflicts[0].key]: 10 });
    expect(chosen.rows[0].prices[0].unitPrice).toBe(10);
  });

  it("diz por que cada item ficou de fora", () => {
    const { rows, skipped } = mergeQuotes(
      [
        quote("1.xlsx", "Ouro", [
          item("", 5),
          item("A", null),
          item("B", 7, ""),
        ]),
      ],
      [],
      {}
    );
    expect(rows).toEqual([]);
    expect(skipped.map((s) => s.reason)).toEqual([
      "sem código",
      "sem preço no nível Ouro",
      "sem nome no orçamento e ainda não cadastrado",
    ]);
  });
});

describe("buildQuotesInput", () => {
  const merged = mergeQuotes(
    [quote("1.xlsx", "Ouro", [item("A", 10)])],
    [],
    {}
  );
  const base = {
    companyFactoryId: "cf-1",
    merged,
    pricesPerUnit: false,
    target: { id: "pl-1", name: "Atual" },
    listName: " Nova ",
    region: " PE ",
    validFrom: new Date(2026, 0, 5),
    validUntil: null,
  };

  it("completa a tabela escolhida", () => {
    expect(buildQuotesInput({ ...base, mode: "add" })).toMatchObject({
      addToPriceListId: "pl-1",
      listName: "Atual",
      region: "",
      tiers: ["Ouro"],
      rows: [{ sku: "A", packDefaulted: true }],
    });
  });

  it("cria tabela nova sem apontar para a existente", () => {
    expect(buildQuotesInput({ ...base, mode: "new" })).toMatchObject({
      addToPriceListId: null,
      listName: "Nova",
      region: "PE",
      validFrom: "2026-01-05",
    });
  });
});

it("conta os cadastrados que nenhum orçamento trouxe", () => {
  expect(
    countMissingFromCatalog([{ sku: "A" }], [product("A"), product("B")])
  ).toBe(1);
});
