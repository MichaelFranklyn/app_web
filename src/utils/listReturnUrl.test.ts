import { beforeEach, describe, expect, it } from "vitest";
import { recallListUrl, rememberListUrl } from "./listReturnUrl";

describe("listReturnUrl", () => {
  beforeEach(() => sessionStorage.clear());

  it("devolve o último recorte da lista para o link da raiz", () => {
    rememberListUrl("/orders", "factory=7&page=2");
    expect(recallListUrl("/orders")).toBe("/orders?factory=7&page=2");
  });

  it("esquece o recorte quando a lista volta a ficar limpa", () => {
    rememberListUrl("/orders", "factory=7");
    rememberListUrl("/orders", "");
    expect(recallListUrl("/orders")).toBe("/orders");
  });

  it("não mexe em link com query própria nem em outra rota", () => {
    rememberListUrl("/goals", "month=2026-11-01");
    expect(recallListUrl("/goals?month=2026-12-01")).toBe(
      "/goals?month=2026-12-01"
    );
    expect(recallListUrl("/clients")).toBe("/clients");
  });
});
