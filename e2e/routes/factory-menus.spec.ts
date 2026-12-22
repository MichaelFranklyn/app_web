import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { emptyConnection, mockGraphql } from "../support/graphql";
import { grantRole } from "../support/role";

/**
 * A fábrica navega como Configurações: o menu principal fica sempre no lugar, e
 * o da fábrica é interno, ao lado do conteúdo. A trilha está em toda tela.
 */
const base = "/factories/factory-1";

const mainLink = (page: Page) =>
  page.locator('aside a[href="/factories"]').first();
const factoryMenu = (page: Page) =>
  page.getByRole("navigation", { name: "Menu da fábrica" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const open = async (page: Page, path: string) => {
  const spy = await mockGraphql(page, {
    FactoryOrders: () => ({ factory_orders: emptyConnection() }),
    FactoryOrderStats: () => ({
      orderStats: {
        totalOrders: 12,
        totalAmount: "24000.00",
        avgTicket: "2000.00",
        invoicedOrders: 9,
        invoicedAmount: "18000.00",
        commissionAmount: "900.00",
      },
    }),
  });
  await grantRole(page, "OWNER");
  await page.goto(path);
  return spy;
};

test("fábrica: o menu interno aparece ao lado do principal, que não sai do lugar", async ({
  page,
}) => {
  await open(page, `${base}/overview`);
  const menu = factoryMenu(page);
  await expect(menu.getByText("Catálogo e preços")).toBeVisible();
  await expect(mainLink(page)).toBeVisible();

  // Abrir o principal não mexe no menu da fábrica.
  await button(page, "Expandir menu").click();
  await expect(button(page, "Recolher menu")).toBeVisible();
  await expect(menu.getByText("Prazos", { exact: true })).toBeVisible();

  // Trocar de seção mantém o principal como a pessoa deixou.
  await menu.getByRole("link", { name: "Contatos" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(menu.getByRole("link", { name: "Contatos" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(button(page, "Recolher menu")).toBeVisible();
});

test("fábrica no celular: as seções são uma faixa no topo, e a gaveta é a principal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, `${base}/orders`);
  await expect(
    factoryMenu(page).getByRole("link", { name: "Pedidos" })
  ).toBeInViewport();
  await expect(factoryMenu(page).getByText("Vendas")).toBeHidden();

  await button(page, "Abrir menu").click();
  await expect(mainLink(page)).toBeInViewport();
});

test("fábrica: a trilha está na seção e na subrota", async ({ page }) => {
  await open(page, `${base}/orders`);
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail).toContainText("Pedidos");

  await page.goto(`${base}/price-lists/import`);
  await expect(trail.getByRole("link", { name: "Fábricas" })).toBeVisible();
  await expect(
    trail.getByRole("link", { name: "Tabelas de preços" })
  ).toHaveAttribute("href", `${base}/price-lists`);
  // A seção segue marcada no menu dentro da subrota.
  await expect(
    factoryMenu(page).getByRole("link", { name: "Tabelas de preços" })
  ).toHaveAttribute("aria-current", "page");
});

test("fábrica: a Visão geral mostra as vendas dos últimos 12 meses", async ({
  page,
}) => {
  const spy = await open(page, `${base}/overview`);

  const sales = page.getByRole("region", {
    name: "Vendas nos últimos 12 meses",
  });
  await expect(sales.getByText("12", { exact: true })).toBeVisible();
  await expect(sales.getByText("9 de 12 pedidos")).toBeVisible();
  expect(JSON.stringify(spy.lastVariables("FactoryOrderStats"))).toContain(
    "factory_id"
  );
});

test("fábrica que não carrega: avisa e o menu principal segue disponível", async ({
  page,
}) => {
  await open(page, "/factories/factory-missing/overview");
  await expect(
    page.getByText("Não foi possível carregar esta página")
  ).toBeVisible();
  await expect(mainLink(page)).toBeVisible();
});

test("menu: clique duplo no botão abre o menu e não sai da tela", async ({
  page,
}) => {
  await open(page, "/orders");
  // O intervalo dá tempo de o menu abrir e um link parar sob o cursor.
  await button(page, "Expandir menu").dblclick({ delay: 150 });
  await expect(button(page, "Recolher menu")).toBeVisible();
  await expect(page).toHaveURL(/\/orders$/);
});
