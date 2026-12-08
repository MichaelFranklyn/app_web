import { describe, expect, it } from "vitest";

import { acceptLabel } from "./acceptLabel";

describe("acceptLabel", () => {
  it("extensão e MIME do mesmo formato aparecem uma vez", () => {
    expect(acceptLabel(".pdf,application/pdf")).toBe("PDF");
    expect(acceptLabel(".xml,text/xml,application/xml")).toBe("XML");
  });

  it("lista as extensões na ordem do accept", () => {
    expect(acceptLabel(".xlsx,.xls,.csv")).toBe("XLSX, XLS, CSV");
  });

  it("traduz imagens pelo nome comum", () => {
    expect(acceptLabel("image/png,image/jpeg,image/webp")).toBe(
      "PNG, JPG, WEBP"
    );
  });

  it("curinga não vira formato", () => {
    expect(acceptLabel("image/*")).toBe("");
  });
});
