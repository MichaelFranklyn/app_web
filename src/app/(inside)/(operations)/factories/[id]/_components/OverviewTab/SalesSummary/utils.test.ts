import { describe, expect, it } from "vitest";
import { buildLastYearInput, oneYearBefore } from "./utils";

describe("oneYearBefore", () => {
  it("volta um ano no mesmo dia", () => {
    expect(oneYearBefore("2026-12-22")).toBe("2025-12-22");
  });

  it("não inventa 29 de fevereiro em ano comum", () => {
    expect(oneYearBefore("2028-02-29")).toBe("2027-02-28");
  });
});

describe("buildLastYearInput", () => {
  it("recorta pela fábrica e pelos últimos 12 meses", () => {
    expect(buildLastYearInput("f-1", "2026-12-22").filters).toEqual([
      { field: "factory_id", operator: "eq", value: "f-1" },
      { field: "order_date", operator: "gte", value: "2025-12-22" },
      { field: "order_date", operator: "lte", value: "2026-12-22" },
    ]);
  });
});
