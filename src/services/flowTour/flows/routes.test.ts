import { describe, expect, it } from "vitest";

import { getFlowsForRoute } from ".";

describe("getFlowsForRoute", () => {
  it("não confunde a página de importar com o detalhe de uma tabela", () => {
    expect(
      getFlowsForRoute("/factories/f1/price-lists/import", "OWNER")
    ).toEqual([]);
    expect(
      getFlowsForRoute("/factories/f1/price-lists/import-quotes", "OWNER")
    ).toEqual([]);
    expect(
      getFlowsForRoute("/factories/f1/price-lists/pl-1", "OWNER").length
    ).toBeGreaterThan(0);
  });
});
