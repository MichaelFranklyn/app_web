import { describe, expect, it } from "vitest";

import { HistoryResult, HistoryRowInput } from "./interface";
import {
  ImportStoppedError,
  chunkByOrder,
  mergeResults,
  missingProductsAmount,
} from "./utils";

describe("chunkByOrder", () => {
  const row = (ref: string, n: number): HistoryRowInput => ({
    row: n,
    externalRef: ref,
    clientDocument: "1",
    factoryId: "f",
    sellerId: "s",
    orderDate: "2026-01-01",
    productCode: String(n),
    productName: null,
    quantity: "1",
    unitPrice: "1",
    total: null,
    status: "DELIVERED",
    clientName: null,
    invoiceNumber: null,
    invoicedAt: null,
    paymentTerms: null,
  });

  it("nunca parte um pedido entre dois lotes", () => {
    const rows = [
      row("A", 1),
      row("A", 2),
      row("B", 3),
      row("B", 4),
      row("C", 5),
    ];
    const chunks = chunkByOrder(rows, 3);
    expect(chunks.map((c) => c.map((r) => r.externalRef))).toEqual([
      ["A", "A"],
      ["B", "B", "C"],
    ]);
  });
});

describe("mergeResults", () => {
  const result = (patch: Partial<HistoryResult>): HistoryResult => ({
    dryRun: true,
    totalRows: 10,
    ordersCreated: 2,
    ordersAlreadyImported: 0,
    ordersSkipped: 1,
    itemsImported: 8,
    itemsSkipped: 2,
    linksCreated: 1,
    clientsCreated: 1,
    productsCreated: 0,
    sellerAccessesGranted: 0,
    installmentsCreated: 3,
    issues: [],
    missingProducts: [],
    missingClients: [],
    missingSellerAccess: [],
    newPaymentTerms: [],
    ...patch,
  });

  it("soma contadores e junta as listas pela chave", () => {
    const merged = mergeResults([
      result({ missingClients: [{ document: "1", rows: 2 }] }),
      result({
        missingClients: [
          { document: "1", rows: 3 },
          { document: "2", rows: 9 },
        ],
      }),
    ]);
    expect(merged.ordersCreated).toBe(4);
    expect(merged.totalRows).toBe(20);
    expect(merged.installmentsCreated).toBe(6);
    expect(merged.clientsCreated).toBe(2);
    expect(merged.missingClients).toEqual([
      { document: "2", rows: 9 },
      { document: "1", rows: 5 },
    ]);
  });

  it("soma linhas e valor do produto que falta em várias partes", () => {
    const product = {
      factoryId: "f1",
      factory: null,
      code: "1508",
      name: "Fogão",
      rows: 1,
      amount: "880.00",
    };
    const merged = mergeResults([
      result({ missingProducts: [product] }),
      result({
        missingProducts: [
          { ...product, rows: 2, amount: "120.50" },
          { ...product, code: "8057", amount: "10.00" },
        ],
      }),
    ]);
    const fogao = merged.missingProducts.find((p) => p.code === "1508");
    expect(fogao).toMatchObject({ rows: 3, amount: "1000.50" });
    expect(missingProductsAmount(merged)).toBeCloseTo(1010.5);
  });

  it("soma pedidos do vendedor sem a fábrica e os acessos liberados", () => {
    const access = {
      sellerId: "s1",
      seller: { id: "s1", name: "Ana" },
      factoryId: "f1",
      factory: null,
      orders: 1,
    };
    const merged = mergeResults([
      result({ missingSellerAccess: [access], sellerAccessesGranted: 1 }),
      result({
        missingSellerAccess: [
          { ...access, orders: 2 },
          { ...access, sellerId: "s2", orders: 1 },
        ],
      }),
    ]);
    expect(merged.missingSellerAccess).toEqual([
      { ...access, orders: 3 },
      { ...access, sellerId: "s2", orders: 1 },
    ]);
    expect(merged.sellerAccessesGranted).toBe(1);
  });

  it("conta uma vez o prazo novo que volta em várias partes", () => {
    const term = { factoryId: "f1", factory: null, name: "30/60/90/120" };
    const merged = mergeResults([
      result({ newPaymentTerms: [term] }),
      result({
        newPaymentTerms: [term, { ...term, factoryId: "f2" }],
      }),
    ]);
    expect(merged.newPaymentTerms).toHaveLength(2);
  });
});

describe("ImportStoppedError", () => {
  it("falha na primeira parte: diz que nada foi gravado, com o motivo do servidor", () => {
    const error = new ImportStoppedError(
      "Fábrica sem tabela de preço.",
      0,
      3,
      0
    );
    expect(error.isPartial).toBe(false);
    expect(error.message).toBe(
      "A importação não foi feita e nada foi gravado: Fábrica sem tabela de preço."
    );
  });

  it("parada no meio: diz quantos pedidos entraram e onde desfazer", () => {
    const error = new ImportStoppedError("tempo esgotado", 2, 5, 40);
    expect(error.isPartial).toBe(true);
    expect(error.message).toContain("parou na parte 3 de 5: tempo esgotado.");
    expect(error.message).toContain("40 pedidos já entraram e estão");
    expect(error.message).toContain('"Importações feitas"');
  });

  it("sem motivo do servidor, ainda explica", () => {
    expect(new ImportStoppedError("", 0, 1, 0).message).toBe(
      "A importação não foi feita e nada foi gravado: não foi possível importar o histórico."
    );
  });
});
