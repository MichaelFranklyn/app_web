import { expect, test } from "../support/fixtures";
import { mockGraphql } from "../support/graphql";

const empty = () => ({
  edges: [],
  pageInfo: { hasNextPage: false, endCursor: null },
  totalCount: 0,
});

const csv = (name: string, content: string) => ({
  name,
  mimeType: "text/csv",
  buffer: Buffer.from(content, "utf-8"),
});

const job = (status: string) => ({
  id: "imp-1",
  status,
  isStale: false,
});

test("junta orçamentos de níveis diferentes em uma importação só", async ({
  page,
}) => {
  const spy = await mockGraphql(page, {
    FactoryPriceLists: () => ({ factory_price_lists: empty() }),
    PriceTiers: () => ({ price_tiers: empty() }),
    QuoteProducts: () => ({ quote_products: empty() }),
    StartFactoryPriceListImport: () => ({
      startFactoryPriceListImport: {
        status: true,
        message: "ok",
        data: job("PENDING"),
      },
    }),
    PriceListImport: () => ({
      priceListImport: {
        status: true,
        message: "ok",
        data: {
          ...job("DONE"),
          message: "Tabela importada.",
          error: null,
          result: {
            listName: "Orçamentos 2026",
            totalRows: 3,
            tiers: ["Ouro", "Prata"],
            productsCreated: 3,
            productsReused: 0,
            pricesSet: 4,
            failed: 0,
            attention: 0,
            errors: [],
          },
        },
      },
    }),
  });

  await page.goto("/factories/factory-1/price-lists");
  await page.getByRole("button", { name: "Nova tabela" }).first().click();
  await page.getByRole("button", { name: "Usar orçamentos" }).click();
  await page.waitForURL("**/price-lists/import-quotes");

  await page
    .locator('input[type="file"]')
    .setInputFiles([
      csv(
        "ouro-1.csv",
        "Codigo;Descricao;Qtd;Valor Unitario;Valor Total\nA1;Balde;10;10,00;100,00\nA2;Bacia;10;20,00;200,00\n"
      ),
      csv(
        "ouro-2.csv",
        "Codigo;Descricao;Qtd;Valor Unitario;Valor Total\nA3;Copo;10;5,00;50,00\n"
      ),
      csv(
        "prata.csv",
        "Codigo;Descricao;Qtd;Valor Unitario;Valor Total\nA1;Balde;10;12,00;120,00\n"
      ),
    ]);

  const next = page.getByRole("button", { name: "Próximo" });
  const tierInputs = page.getByPlaceholder("Ex: Ouro");
  await expect(tierInputs).toHaveCount(3);
  await expect(next).toBeDisabled();
  await tierInputs.nth(0).pressSequentially("Ouro");

  // O nível já digitado vira opção nos outros orçamentos.
  const tierSelects = page.getByRole("combobox", {
    name: /De qual nível comercial/,
  });
  await expect(tierSelects).toHaveCount(2);
  await tierSelects.nth(0).click();
  await page.getByRole("option", { name: "Ouro", exact: true }).click();
  await tierSelects.nth(1).click();
  await page.getByRole("option", { name: "Criar outro nível" }).click();
  await tierInputs.nth(1).pressSequentially("Prata");
  await page.screenshot({
    path: test.info().outputPath("quotes.png"),
    fullPage: true,
  });
  await next.click();

  await expect(page.getByText("são 3 produtos no total")).toBeVisible();
  await expect(page.getByText("1 produto (faltam 2)")).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("review.png"),
    fullPage: true,
  });
  await next.click();

  await page.getByLabel(/Nome da tabela/).fill("Orçamentos 2026");
  await page.getByRole("button", { name: "Importar preços" }).click();

  const { input } = await spy.waitForCall("StartFactoryPriceListImport");
  expect(input).toMatchObject({
    listName: "Orçamentos 2026",
    addToPriceListId: null,
    tiers: ["Ouro", "Prata"],
    rows: [
      {
        sku: "A1",
        prices: [
          { tierName: "Ouro", unitPrice: 10 },
          { tierName: "Prata", unitPrice: 12 },
        ],
      },
      { sku: "A2", prices: [{ tierName: "Ouro", unitPrice: 20 }] },
      { sku: "A3", prices: [{ tierName: "Ouro", unitPrice: 5 }] },
    ],
  });
  await expect(
    page.getByRole("button", { name: "Voltar às tabelas" })
  ).toBeVisible();
});
