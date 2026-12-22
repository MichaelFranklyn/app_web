import { expect, test } from "../support/fixtures";
import { mockGraphql } from "../support/graphql";

/**
 * Importar tabela de preços: página própria (factories/[id]/price-lists/import).
 * Percorre o assistente inteiro e confere o que chega ao backend — a resposta
 * sobre "o preço é de quê?" muda a tabela toda.
 */
const base = "/factories/factory-1/price-lists";
const empty = () => ({
  edges: [],
  pageInfo: { hasNextPage: false, endCursor: null },
  totalCount: 0,
});

const CSV = [
  "Código;Produto;Quantidade por embalagem;Preço",
  "1;Torneira;12;10,50",
  "2;Registro;1;20,00",
].join("\n");

const mockImport = (page: Parameters<typeof mockGraphql>[0]) =>
  mockGraphql(page, {
    FactoryPriceLists: () => ({ factory_price_lists: empty() }),
    PriceTiers: () => ({ price_tiers: empty() }),
    ImportTemplates: () => ({ importTemplates: empty() }),
    ImportPLUnits: () => ({ productUnits: empty() }),
    ImportPLUnitLabels: () => ({ productUnitLabels: empty() }),
    StartFactoryPriceListImport: () => ({
      startFactoryPriceListImport: {
        status: true,
        message: "ok",
        data: { id: "imp-1", status: "PENDING", isStale: false },
      },
    }),
    PriceListImport: () => ({
      priceListImport: {
        status: true,
        message: "ok",
        data: {
          id: "imp-1",
          status: "DONE",
          isStale: false,
          message: "2 produtos importados",
          error: null,
          result: {
            listName: "tabela",
            totalRows: 2,
            tiers: ["Varejo"],
            productsCreated: 2,
            productsReused: 0,
            pricesSet: 2,
            failed: 0,
            attention: 0,
            errors: [],
          },
        },
      },
    }),
  });

test("importar tabela: da lista de preços até o resultado, em página própria", async ({
  page,
}) => {
  const spy = await mockImport(page);
  await page.goto(base);
  await page.getByRole("button", { name: "Nova tabela" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Importar planilha" })
    .click();
  await expect(page).toHaveURL(/\/price-lists\/import$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.locator('input[type="file"]').setInputFiles({
    name: "tabela.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(CSV, "utf-8"),
  });
  const next = page.getByRole("button", { name: "Próximo" });

  await expect(page.getByText("A planilha está certa?")).toBeVisible();
  await next.click();
  await expect(next).toBeEnabled();

  // O que a planilha não tem já vem respondido; ninguém precisa preencher.
  await expect(page.getByText("Dados principais")).toBeVisible();
  // Os três primeiros campos são os obrigatórios; o quarto já é opcional.
  await expect(
    page.getByRole("combobox", { name: "Selecione a coluna" }).nth(3)
  ).toHaveValue("Não tem na planilha");
  await next.click();

  await expect(page.getByText("Onde estão os preços?")).toBeVisible();
  const question = page.getByRole("group", {
    name: /10,50 é o preço de quê\?/,
  });
  await expect(question).toBeVisible();
  await question.getByText("De 1 unidade").click();
  await next.click();
  await next.click();

  await page.getByRole("button", { name: "Importar tabela" }).click();
  await expect(
    page.getByRole("button", { name: "Voltar às tabelas" })
  ).toBeVisible();

  const { input } = (await spy.waitForCall("StartFactoryPriceListImport")) as {
    input: { pricesPerUnit: boolean; rows: unknown[] };
  };
  expect(input.pricesPerUnit).toBe(true);
  expect(input.rows).toHaveLength(2);
});

test("importar tabela: sair com o arquivo aberto pede confirmação", async ({
  page,
}) => {
  await mockImport(page);
  await page.goto(`${base}/import`);
  await page.locator('input[type="file"]').setInputFiles({
    name: "tabela.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(CSV, "utf-8"),
  });
  await expect(page.getByText("A planilha está certa?")).toBeVisible();
  await page
    .getByRole("navigation", { name: /breadcrumb|trilha/i })
    .getByRole("link", { name: "Tabelas de preços" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL(/\/price-lists\/import$/);
});

for (const route of ["import", "import-quotes"]) {
  test(`${route}: Cancelar sem arquivo volta direto para as tabelas`, async ({
    page,
  }) => {
    await mockImport(page);
    await page.goto(`${base}/${route}`);
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page).toHaveURL(/\/price-lists$/);
  });
}

test("importar tabela: Cancelar com o arquivo aberto pergunta antes", async ({
  page,
}) => {
  await mockImport(page);
  await page.goto(`${base}/import`);
  await page.locator('input[type="file"]').setInputFiles({
    name: "tabela.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(CSV, "utf-8"),
  });
  await expect(page.getByText("A planilha está certa?")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Sair e descartar" }).click();
  await expect(page).toHaveURL(/\/price-lists$/);
});
