import { describe, expect, it } from "vitest";

import { WorkbookData } from "@/utils/import/reader";

import { ReviewRow } from "./interface";
import {
  guessMapping,
  guessOrderSheet,
  percentToAmount,
  priceCheck,
} from "./utils";

const wb = (sheets: Record<string, number>): WorkbookData => ({
  sheetNames: Object.keys(sheets),
  sheets: Object.fromEntries(
    Object.entries(sheets).map(([name, rows]) => [
      name,
      Array.from({ length: rows }, () => ["x"]),
    ])
  ),
});

describe("guessOrderSheet", () => {
  it("prefere a aba do PEDIDO mesmo quando não é a maior", () => {
    // Caso PADRÃO FORTE: 'Base' é a maior (catálogo), mas o pedido está em 'PEDIDO'.
    const workbook = wb({
      PEDIDO: 20,
      Ajuste: 5,
      "Base Padrão Kit": 100,
      Base: 800,
    });
    expect(guessOrderSheet(workbook)).toBe("PEDIDO");
  });

  it("reconhece variações de nome (Ficha/Orçamento)", () => {
    expect(guessOrderSheet(wb({ Base: 500, "Ficha Pedido": 30 }))).toBe(
      "Ficha Pedido"
    );
    expect(guessOrderSheet(wb({ Dados: 500, Orçamento: 12 }))).toBe(
      "Orçamento"
    );
  });

  it("sem nome reconhecível, cai para a 1ª aba não vazia (nunca a maior)", () => {
    expect(guessOrderSheet(wb({ Vazia: 0, Primeira: 3, Grande: 900 }))).toBe(
      "Primeira"
    );
  });

  it("retorna null quando não há aba com conteúdo", () => {
    expect(guessOrderSheet(wb({ A: 0, B: 0 }))).toBeNull();
  });
});

describe("guessMapping", () => {
  it("prefere QUANTIDADE TOTAL sobre QUANT. DE EMBALAGEM (PADRÃO FORTE)", () => {
    const headers = [
      "CODIGO",
      "DESCRIÇÃO DA MERCADORIA",
      "EMBALAGEM MINIMA",
      "QUANT. DE EMBALAGEM",
      "QUANTIDADE TOTAL",
      "VALOR UNITÁRIO",
    ];
    const m = guessMapping(headers);
    expect(m.sku).toEqual({ kind: "column", index: 0 });
    expect(m.quantity).toEqual({ kind: "column", index: 4 });
    expect(m.unitPrice).toEqual({ kind: "column", index: 5 });
  });

  it("cai para o palpite genérico quando não há coluna 'total'", () => {
    const m = guessMapping(["Código", "Qtde", "Preço"]);
    expect(m.quantity).toEqual({ kind: "column", index: 1 });
  });
});

describe("percentToAmount", () => {
  it("converte o desconto combinado em reais da linha", () => {
    expect(percentToAmount(10, 120, 100)).toBe(1200);
  });

  it("sem percentual, não desconta", () => {
    expect(percentToAmount(0, 120, 100)).toBe(0);
    expect(percentToAmount(undefined, 120, 100)).toBe(0);
  });

  it("ignora percentual negativo — desconto não aumenta preço", () => {
    expect(percentToAmount(-5, 120, 100)).toBe(0);
  });

  it("arredonda na casa que o banco guarda", () => {
    // `discount` é NUMERIC(12,4): mais casas seriam truncadas no servidor.
    // 7 × 12,34 × 3,33% = 2,876454 → 2,8765
    expect(percentToAmount(3.33, 7, 12.34)).toBe(2.8765);
  });
});

describe("priceCheck", () => {
  const row = (
    patch: Partial<ReviewRow> = {},
    confidence = "70"
  ): ReviewRow => ({
    candidate: {
      rowIndex: 1,
      rawSku: "A1",
      rawName: null,
      quantity: "1",
      matched: true,
      productId: "p1",
      productName: "Produto",
      tierId: "ouro",
      tierName: "Ouro",
      unitPrice: "80",
      confidence,
      message: null,
      tierOptions: [
        { tierId: "ouro", tierName: "Ouro", unitPrice: "100" },
        { tierId: "prata", tierName: "Prata", unitPrice: "80" },
      ],
    },
    include: true,
    tierId: "ouro",
    quantity: "1",
    unitPrice: "80,00",
    ipiRate: "",
    ...patch,
  });

  it("diz de quanto é a diferença, e não um percentual fixo", () => {
    expect(priceCheck(row()).label).toBe("20% abaixo da tabela");
    expect(priceCheck(row({ unitPrice: "105,00" })).label).toBe(
      "5% acima da tabela"
    );
    expect(priceCheck(row({ unitPrice: "99,80" })).label).toBe(
      "Menos de 1% abaixo da tabela"
    );
  });

  it("acompanha a troca de nível", () => {
    expect(priceCheck(row({ tierId: "prata" }))).toEqual({
      label: "Preço confere",
      tone: "green",
    });
  });

  it("separa produto não encontrado, sem tabela e sem preço no arquivo", () => {
    const base = row();
    expect(
      priceCheck({
        ...base,
        candidate: { ...base.candidate, productId: null },
      }).tone
    ).toBe("red");
    expect(priceCheck(row({ tierId: null })).label).toBe("Sem preço na tabela");
    const fromTable = row({ unitPrice: "100,00" }, "90");
    fromTable.candidate.unitPrice = "100";
    expect(priceCheck(fromTable).label).toBe("Preço da tabela");
  });
});
