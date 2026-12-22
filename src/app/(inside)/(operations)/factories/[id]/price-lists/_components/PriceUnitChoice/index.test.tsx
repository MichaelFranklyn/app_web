import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ImportPreviewRow } from "../../import/_components/PriceListImportWizard/preview";
import { PriceUnitChoice } from ".";

const example = {
  sku: "1",
  name: "Torneira",
  unitPerPack: 12,
  prices: [{ tierName: "Preço", unitPrice: 10.5 }],
} as ImportPreviewRow;

describe("PriceUnitChoice", () => {
  it("pergunta com o preço do arquivo e mostra a conta em cada resposta", () => {
    render(
      <PriceUnitChoice
        example={example}
        pricesPerUnit={false}
        onChange={vi.fn()}
      />
    );
    expect(
      screen.getByRole("group", { name: /10,50 é o preço de quê\?/ })
    ).toBeTruthy();
    expect(screen.getByText(/embalagem com 12 custa.*126,00/)).toBeTruthy();
    expect(screen.getByText(/12 unidades juntas custam.*10,50/)).toBeTruthy();
  });

  it("'De 1 unidade' liga o preço por unidade", () => {
    const onChange = vi.fn();
    render(
      <PriceUnitChoice
        example={example}
        pricesPerUnit={false}
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByText("De 1 unidade"));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
