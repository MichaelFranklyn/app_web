import { describe, expect, it } from "vitest";

import { ImportPreviewRow, pickPreviewRows, PREVIEW_SIZE } from "./preview";

const row = (name: string, unitPerPack: number, price: number | null) =>
  ({
    name,
    unitPerPack,
    prices: price === null ? [] : [{ tierName: "Varejo", unitPrice: price }],
  }) as unknown as ImportPreviewRow;

describe("pickPreviewRows", () => {
  it("põe na frente quem vem em embalagem com mais de uma unidade", () => {
    const rows = [row("A", 1, 5), row("B", 1, 5), row("C", 12, 5)];
    expect(pickPreviewRows(rows).map((r) => r.name)).toEqual(["C", "A", "B"]);
  });

  it("ignora produto sem preço e respeita o limite", () => {
    const rows = [
      row("Sem preço", 12, null),
      ...["A", "B", "C", "D"].map((name) => row(name, 1, 5)),
    ];
    const picked = pickPreviewRows(rows).map((r) => r.name);
    expect(picked).toHaveLength(PREVIEW_SIZE);
    expect(picked).not.toContain("Sem preço");
  });
});
