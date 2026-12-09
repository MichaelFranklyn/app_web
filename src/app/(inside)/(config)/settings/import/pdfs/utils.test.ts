import { describe, expect, it } from "vitest";

import { PdfImportBatch, PdfImportFile, PdfOrderItem } from "./interface";
import { HistoryResult } from "../interface";
import {
  batchBadge,
  batchCounts,
  batchOpenedAt,
  buildPdfRows,
  fileAmounts,
  fileBadge,
  fileItemsTotal,
  fileReadingSigns,
  filePriceTaxesNote,
  hashFile,
  fileBlocker,
  firstPdfToCheck,
  pdfStepBlocker,
  fileStatus,
  freePdfSlots,
  importedFileIds,
  paymentTermDays,
  paymentTermsHint,
  pickedId,
  rowStatus,
  applySuggestions,
  buildPdfCorrections,
  filePaymentTerms,
  isSuggestedClient,
  isSuggestedTerms,
  undoClientSuggestion,
  undoTermsSuggestion,
  withSuggestions,
} from "./utils";

const batch = (over: Partial<PdfImportBatch> = {}): PdfImportBatch => ({
  id: "b1",
  factoryId: "f1",
  factoryName: "Fábrica",
  sellerId: null,
  defaultStatus: "DELIVERED",
  createdAt: "2026-11-17T10:00:00Z",
  totalFiles: 0,
  pendingFiles: 0,
  readFiles: 0,
  failedFiles: 0,
  importedFiles: 0,
  ...over,
});

const file = (over: Partial<PdfImportFile> = {}): PdfImportFile => ({
  id: "p1",
  fileName: "573.pdf",
  size: 1000,
  status: "READ",
  isStale: false,
  header: {
    clientDocument: "12345678000190",
    clientName: "Mercado Bom",
    orderDate: "2026-03-10",
    orderNumber: "573",
    invoiceNumber: null,
    paymentTerms: "30/60",
  },
  items: [
    {
      code: "A1",
      name: "Pote",
      quantity: "10",
      unitPrice: "2.50",
      ipiRate: null,
    },
    {
      code: "B2",
      name: "Tampa",
      quantity: "5",
      unitPrice: "1.00",
      ipiRate: null,
    },
  ],
  unreadableRows: 0,
  error: null,
  createdAt: "2026-11-17T10:00:00Z",
  readAt: "2026-11-17T10:00:05Z",
  clientId: "c1",
  clientName: "Mercado Bom",
  suggestedSellerId: "s-cliente",
  ...over,
});

describe("hashFile", () => {
  it("devolve o SHA-256 em hex", async () => {
    // O Blob do jsdom não tem `arrayBuffer`; o do navegador tem.
    const blob = {
      arrayBuffer: async () => new TextEncoder().encode("abc").buffer,
    };
    expect(await hashFile(blob as Pick<Blob, "arrayBuffer">)).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });
});

describe("rowStatus", () => {
  it("com nota fiscal, o confirmado vira faturado", () => {
    expect(rowStatus("CONFIRMED", "123")).toBe("INVOICED");
    expect(rowStatus("SENT_TO_FACTORY", "123")).toBe("INVOICED");
  });
  it("sem nota, ou já depois dela, fica o do lote", () => {
    expect(rowStatus("CONFIRMED", null)).toBe("CONFIRMED");
    expect(rowStatus("DELIVERED", "123")).toBe("DELIVERED");
  });
});

describe("buildPdfRows", () => {
  it("vira uma linha por item, com o pedido e o vendedor do cliente", () => {
    const built = buildPdfRows(batch(), [file()], {});
    expect(built.rows).toHaveLength(2);
    expect(built.rows[0]).toMatchObject({
      row: 1,
      externalRef: "573",
      clientDocument: "12345678000190",
      factoryId: "f1",
      sellerId: "s-cliente",
      orderDate: "2026-03-10",
      productCode: "A1",
      quantity: "10",
      status: "DELIVERED",
      paymentTerms: "30/60",
    });
    expect(built.labels).toEqual({
      1: "573.pdf, item 1",
      2: "573.pdf, item 2",
    });
    expect(built.fileIds).toEqual(["p1"]);
    expect(built.problems).toEqual([]);
  });

  it("o vendedor do lote vale sobre o do cliente, e o escolhido no PDF sobre os dois", () => {
    expect(
      buildPdfRows(batch({ sellerId: "s-lote" }), [file()], {}).rows[0].sellerId
    ).toBe("s-lote");
    expect(
      buildPdfRows(batch({ sellerId: "s-lote" }), [file()], {
        p1: { sellerId: "s-pdf" },
      }).rows[0].sellerId
    ).toBe("s-pdf");
  });

  it("sem número do pedido, o nome do arquivo identifica o pedido", () => {
    const pdf = file({ header: { ...file().header!, orderNumber: null } });
    expect(buildPdfRows(batch(), [pdf], {}).rows[0].externalRef).toBe(
      "573.pdf"
    );
  });

  it("sem data, o PDF fica de fora até a data ser informada", () => {
    const pdf = file({ header: { ...file().header!, orderDate: null } });
    const blocked = buildPdfRows(batch(), [pdf], {});
    expect(blocked.rows).toEqual([]);
    expect(blocked.problems).toEqual([
      { row: 1, message: "informe a data do pedido." },
    ]);
    expect(blocked.labels[1]).toBe("573.pdf");
    const fixed = buildPdfRows(batch(), [pdf], {
      p1: { orderDate: "2026-04-01" },
    });
    expect(fixed.rows[0].orderDate).toBe("2026-04-01");
  });

  it("sem vendedor para o cliente, aponta o problema", () => {
    const built = buildPdfRows(
      batch(),
      [file({ suggestedSellerId: null })],
      {}
    );
    expect(built.rows).toEqual([]);
    expect(built.problems[0].message).toMatch(/vendedor/);
  });

  it("cliente fora da carteira pede o vendedor deste pedido", () => {
    const built = buildPdfRows(
      batch(),
      [file({ clientId: null, suggestedSellerId: null })],
      {}
    );
    expect(built.problems[0].message).toMatch(/não está na carteira/);
  });

  it("deixa de fora os importados; aponta os que falharam", () => {
    const built = buildPdfRows(
      batch(),
      [
        file({ id: "a", status: "IMPORTED" }),
        file({
          id: "c",
          fileName: "ruim.pdf",
          status: "FAILED",
          error: "PDF escaneado.",
        }),
      ],
      {}
    );
    expect(built.rows).toEqual([]);
    expect(built.fileIds).toEqual([]);
    expect(built.problems).toEqual([{ row: 1, message: "PDF escaneado." }]);
    expect(built.labels[1]).toBe("ruim.pdf");
  });

  it("sem CNPJ no PDF, usa o do cliente achado pelo código na fábrica", () => {
    const pdf = file({
      header: { ...file().header!, clientDocument: null, clientCode: "23401" },
      clientDocument: "98765432000110",
      clientMatchedBy: "FACTORY_CODE",
    });
    const built = buildPdfRows(batch(), [pdf], {});
    expect(built.problems).toEqual([]);
    expect(built.rows[0].clientDocument).toBe("98765432000110");
  });

  it("sem CNPJ e sem cliente com o código, explica o que cadastrar", () => {
    const noCnpj = { ...file().header!, clientDocument: null };
    const withCode = buildPdfRows(
      batch(),
      [file({ header: { ...noCnpj, clientCode: "23401" }, clientId: null })],
      {}
    );
    expect(withCode.rows).toEqual([]);
    expect(withCode.problems[0].message).toMatch(/código 23401/);
    const noCode = buildPdfRows(batch(), [file({ header: noCnpj })], {});
    expect(noCode.problems[0].message).toBe(
      "o PDF não traz o CNPJ nem o código do cliente. Escolha o cliente da carteira ou digite o CNPJ."
    );
  });

  it("a observação do PDF vai uma vez, na primeira linha do pedido", () => {
    const pdf = file({
      header: { ...file().header!, notes: "Entregar sexta." },
    });
    const built = buildPdfRows(batch(), [pdf], {});
    expect(built.rows.map((r) => r.notes)).toEqual(["Entregar sexta.", null]);
  });

  it("numera as linhas em sequência entre os PDFs", () => {
    const built = buildPdfRows(
      batch(),
      [
        file({ id: "a", unreadableRows: 1 }),
        file({ id: "b", fileName: "591.pdf" }),
      ],
      {}
    );
    expect(built.problems).toHaveLength(1);
    expect(built.problems[0].row).toBe(1);
    expect(built.rows.map((r) => r.row)).toEqual([2, 3, 4, 5]);
    expect(built.labels[4]).toBe("591.pdf, item 1");
  });
});

describe("fileBadge", () => {
  it("diferencia o envio caído do que ainda está lendo", () => {
    expect(fileBadge(file({ status: "PENDING" })).label).toBe("Lendo");
    expect(fileBadge(file({ status: "PENDING", isStale: true })).label).toBe(
      "Leitura interrompida"
    );
  });
});

describe("importedFileIds", () => {
  const result = (over: Partial<HistoryResult> = {}): HistoryResult => ({
    dryRun: false,
    totalRows: 0,
    ordersCreated: 0,
    ordersAlreadyImported: 0,
    ordersSkipped: 0,
    itemsImported: 0,
    itemsSkipped: 0,
    linksCreated: 0,
    clientsCreated: 0,
    productsCreated: 0,
    sellerAccessesGranted: 0,
    installmentsCreated: 0,
    issues: [],
    missingProducts: [],
    missingClients: [],
    missingSellerAccess: [],
    newPaymentTerms: [],
    ...over,
  });
  const files = [
    file({ id: "a" }),
    file({
      id: "b",
      header: { ...file().header!, clientDocument: "11.222.333/0001-81" },
    }),
  ];
  const build = buildPdfRows(batch(), files, {});

  it("todos entram quando nada foi recusado", () => {
    expect(importedFileIds(build, files, result())).toEqual(["a", "b"]);
  });

  it("cliente fora da carteira não conta como importado", () => {
    const res = result({
      missingClients: [{ document: "11222333000181", rows: 2 }],
    });
    expect(importedFileIds(build, files, res)).toEqual(["a"]);
  });

  it("PDF com todos os itens recusados não conta; com parte, conta", () => {
    const res = result({
      issues: [
        { row: 1, message: "x" },
        { row: 2, message: "x" },
        { row: 3, message: "x" },
      ],
    });
    expect(importedFileIds(build, files, res)).toEqual(["b"]);
  });
});

describe("lote na lista de lotes", () => {
  it("conta com o plural certo", () => {
    expect(batchCounts(batch({ totalFiles: 1, readFiles: 1 }))).toBe(
      "1 PDF no lote · 1 lido"
    );
    expect(
      batchCounts(batch({ totalFiles: 5, readFiles: 3, failedFiles: 2 }))
    ).toBe("5 PDFs no lote · 3 lidos · 2 não lidos");
  });

  it("diz em que pé está o lote", () => {
    expect(batchBadge(batch({ totalFiles: 0 })).label).toBe("Vazio");
    expect(
      batchBadge(batch({ totalFiles: 2, pendingFiles: 1, readFiles: 1 })).label
    ).toBe("Lendo");
    expect(batchBadge(batch({ totalFiles: 2, readFiles: 2 })).label).toBe(
      "Falta importar"
    );
    expect(
      batchBadge(batch({ totalFiles: 3, importedFiles: 2, failedFiles: 1 }))
        .label
    ).toBe("Importado");
    expect(batchBadge(batch({ totalFiles: 1, failedFiles: 1 })).label).toBe(
      "Não lido"
    );
  });

  it("mostra a hora no fuso do escritório", () => {
    expect(batchOpenedAt("2026-11-17T13:05:00Z")).toBe("17/11/2026 às 10:05");
    expect(batchOpenedAt("lixo")).toBe("—");
  });
});

describe("vendedor e situação escolhidos na prévia", () => {
  const defaults = { sellerId: null, status: "DELIVERED" as const };

  it("o padrão de todos vale sobre o do cliente, e o do PDF sobre os dois", () => {
    const pdfs = [file({ id: "a" }), file({ id: "b", fileName: "b.pdf" })];
    const built = buildPdfRows(
      batch(),
      pdfs,
      { b: { sellerId: "s-pdf", status: "CANCELLED" } },
      { sellerId: "s-todos", status: "INVOICED" }
    );
    expect(built.rows.map((r) => [r.sellerId, r.status])).toEqual([
      ["s-todos", "INVOICED"],
      ["s-todos", "INVOICED"],
      ["s-pdf", "CANCELLED"],
      ["s-pdf", "CANCELLED"],
    ]);
  });

  it("sem vendedor para todos, fica o do cliente", () => {
    const built = buildPdfRows(batch(), [file()], {}, defaults);
    expect(built.rows[0].sellerId).toBe("s-cliente");
  });

  it("com a nota no PDF, confirmado vira faturado; a escolha no PDF manda", () => {
    const pdf = file({
      header: { ...file().header!, invoiceNumber: "991" },
    });
    const confirmed = { sellerId: null, status: "CONFIRMED" as const };
    expect(fileStatus(confirmed, pdf)).toBe("INVOICED");
    expect(fileStatus(confirmed, pdf, { status: "CONFIRMED" })).toBe(
      "CONFIRMED"
    );
  });
});

describe("cliente escolhido na prévia (PDF sem CNPJ nem código)", () => {
  const defaults = { sellerId: "s1", status: "DELIVERED" as const };
  const noClient = file({
    header: { ...file().header!, clientDocument: null, clientCode: "777" },
    clientId: null,
    clientName: null,
    suggestedSellerId: null,
  });

  it("sem escolher, fica de fora pedindo o cliente", () => {
    expect(fileBlocker(defaults, noClient)).toMatch(/código 777/);
  });

  it("CNPJ digitado: exige CNPJ válido e pede para criar se faltar", () => {
    expect(
      fileBlocker(defaults, noClient, {
        clientMode: "typed",
        clientDocument: "11222333000100",
      })
    ).toBe("informe um CNPJ válido.");
    const built = buildPdfRows(
      batch(),
      [noClient],
      { p1: { clientMode: "typed", clientDocument: "11222333000181" } },
      defaults
    );
    expect(built.problems).toEqual([]);
    expect(built.rows[0]).toMatchObject({
      clientDocument: "11222333000181",
      createClient: true,
      factoryClientCode: "777",
    });
  });

  it("da carteira: exige escolher, usa o cliente sem criar e leva o código", () => {
    expect(fileBlocker(defaults, noClient, { clientMode: "wallet" })).toMatch(
      /Escolha o cliente da carteira ou digite o CNPJ\.$/
    );
    const built = buildPdfRows(
      batch(),
      [noClient],
      {
        p1: {
          clientId: "c9",
          clientDocument: "11222333000181",
          clientName: "Mercado Bom Preço",
        },
      },
      defaults
    );
    expect(built.problems).toEqual([]);
    expect(built.rows[0]).toMatchObject({
      clientDocument: "11222333000181",
      clientName: "Mercado Bom Preço",
      createClient: false,
      factoryClientCode: "777",
    });
  });

  it("CNPJ sem cliente escolhido na carteira não basta", () => {
    expect(
      fileBlocker(defaults, noClient, { clientDocument: "11222333000181" })
    ).toMatch(/código 777/);
  });

  it("código digitado vence o lido; apagado vai sem código", () => {
    const typed = buildPdfRows(
      batch(),
      [noClient],
      {
        p1: {
          clientMode: "typed",
          clientDocument: "11222333000181",
          clientCode: " 9001 ",
        },
      },
      defaults
    );
    expect(typed.rows[0].factoryClientCode).toBe("9001");
    const cleared = buildPdfRows(
      batch(),
      [noClient],
      {
        p1: {
          clientMode: "typed",
          clientDocument: "11222333000181",
          clientCode: "",
        },
      },
      defaults
    );
    expect(cleared.rows[0].factoryClientCode).toBeNull();
  });

  it("CNPJ digitado não vale para PDF que já trouxe o cliente", () => {
    const built = buildPdfRows(batch(), [file()], {
      p1: { clientMode: "typed", clientDocument: "11222333000181" },
    });
    expect(built.rows[0]).toMatchObject({
      clientDocument: "12345678000190",
      createClient: false,
    });
  });

  it("cliente achado pelo código não reenvia o código", () => {
    const byCode = file({
      header: { ...file().header!, clientDocument: null, clientCode: "23401" },
      clientDocument: "98765432000110",
      clientMatchedBy: "FACTORY_CODE",
    });
    const built = buildPdfRows(batch(), [byCode], {});
    expect(built.rows[0]).toMatchObject({
      createClient: false,
      factoryClientCode: null,
    });
  });
});

describe("vagas do lote e escolha no select", () => {
  it("lidos e chegando ocupam vaga; importados, falhos e caídos não", () => {
    const files = [
      file({ id: "1" }),
      file({ id: "2", status: "PENDING" }),
      file({ id: "3", status: "PENDING", isStale: true }),
      file({ id: "4", status: "FAILED" }),
      file({ id: "5", status: "IMPORTED" }),
    ];
    expect(freePdfSlots(files)).toBe(18);
    expect(
      freePdfSlots(Array.from({ length: 25 }, (_, i) => file({ id: `${i}` })))
    ).toBe(0);
  });

  it("valor vazio no select vale como nada escolhido", () => {
    expect(pickedId({ value: "", label: "O vendedor de cada cliente" })).toBe(
      null
    );
    expect(pickedId([{ value: "s1", label: "Ana" }])).toBe("s1");
    expect(pickedId(null)).toBe(null);
  });
});

describe("fileItemsTotal", () => {
  const item = (quantity: string, unitPrice: string | null) => ({
    code: "X",
    name: "X",
    quantity,
    unitPrice,
    ipiRate: null,
  });

  it("soma quantidade × preço e conta os itens sem preço", () => {
    const f = file({
      items: [item("10", "2.50"), item("3", "1.10"), item("2", null)],
    });
    const result = fileItemsTotal(f);
    expect(result?.total).toBeCloseTo(28.3);
    expect(result?.unpriced).toBe(1);
  });

  it("é nulo quando nenhum item trouxe preço", () => {
    expect(fileItemsTotal(file({ items: [item("1", null)] }))).toBeNull();
    expect(fileItemsTotal(file({ items: [] }))).toBeNull();
  });
});

describe("fileAmounts", () => {
  const item = (
    quantity: string,
    unitPrice: string | null,
    ipiRate: string | null = null
  ) => ({
    code: "X",
    name: "X",
    quantity,
    unitPrice,
    ipiRate,
  });
  const withTotals = (
    totals: object,
    items: PdfOrderItem[] = [item("10", "157.80")]
  ) => {
    const base = file();
    return file({
      items,
      header: {
        ...base.header!,
        totals: { items: null, ipi: null, st: null, total: null, ...totals },
      },
    });
  };

  it("o total do pedido é o do rodapé, com o IPI que o preço do item não traz", () => {
    const amounts = fileAmounts(
      withTotals({
        items: "1578.00",
        ipi: "51.28",
        st: "0.00",
        total: "1629.29",
      })
    );
    expect(amounts).toMatchObject({
      items: 1578,
      ipi: 51.28,
      st: 0,
      total: 1629.29,
      printedItems: null,
    });
  });

  it("alíquota 0 nos itens é IPI zero, não a falta dele", () => {
    const amounts = fileAmounts(
      withTotals({ ipi: "51.28" }, [item("10", "2.86", "0")])
    );
    expect(amounts?.ipi).toBe(0);
  });

  it("a alíquota por item vale sobre o IPI do rodapé, e sem rodapé o total é a soma", () => {
    const amounts = fileAmounts(
      file({ items: [item("10", "157.80", "3.25")] })
    );
    expect(amounts?.ipi).toBeCloseTo(51.29);
    expect(amounts?.total).toBeCloseTo(1629.29);
  });

  it("acusa quando a soma dos itens não bate com o subtotal impresso", () => {
    const amounts = fileAmounts(
      withTotals({ items: "1629.29", total: "1629.29" })
    );
    expect(amounts?.printedItems).toBe(1629.29);
  });

  it("não acusa diferença de arredondamento nem com item sem preço", () => {
    expect(
      fileAmounts(withTotals({ items: "1578.01" }))?.printedItems
    ).toBeNull();
    expect(
      fileAmounts(
        withTotals({ items: "9999.00" }, [
          item("10", "157.80"),
          item("1", null),
        ])
      )?.printedItems
    ).toBeNull();
  });

  it("subtotal zerado é a coluna do lado, não o dos produtos", () => {
    expect(fileAmounts(withTotals({ items: "0.00" }))?.printedItems).toBeNull();
  });

  it("sem ST no rodapé, a ST que a leitura achou por item entra no total", () => {
    // Pedido do Aldener: 60 × 3,97 com ST de 30,986% → 73,81.
    const amounts = fileAmounts(
      withTotals({}, [{ ...item("60", "3.97"), stRate: "30.986" }])
    );
    expect(amounts?.st).toBeCloseTo(73.81, 2);
    expect(amounts?.total).toBeCloseTo(238.2 + 73.81, 2);
  });

  it("a ST impressa no rodapé vale mais que a dos itens", () => {
    const amounts = fileAmounts(
      withTotals({ st: "70.00" }, [{ ...item("60", "3.97"), stRate: "30.986" }])
    );
    expect(amounts?.st).toBe(70);
  });

  it("sem rodapé e sem alíquota, o total é só a soma dos itens", () => {
    expect(fileAmounts(file())).toMatchObject({
      ipi: 0,
      st: 0,
      printedItems: null,
    });
  });
});

describe("IPI no histórico", () => {
  it("a alíquota de cada item vai na linha", () => {
    const items = [
      {
        code: "A1",
        name: "Pote",
        quantity: "1",
        unitPrice: "2",
        ipiRate: "3.25",
      },
    ];
    expect(buildPdfRows(batch(), [file({ items })], {}).rows[0].ipiRate).toBe(
      "3.25"
    );
  });
  it("a ST do item vai na linha; sem ela, nula (vale a do cadastro)", () => {
    const item = {
      code: "A1",
      name: "Pote",
      quantity: "1",
      unitPrice: "2",
      ipiRate: null,
    };
    const rows = buildPdfRows(
      batch(),
      [file({ items: [{ ...item, stRate: "7.5" }, item] })],
      {}
    ).rows;
    expect(rows.map((row) => row.stRate)).toEqual(["7.5", null]);
  });
});

describe("condição de pagamento", () => {
  it("a digitada vale sobre a lida; apagada, o pedido vai sem condição", () => {
    const rows = (override = {}) =>
      buildPdfRows(batch(), [file()], { p1: override }).rows[0].paymentTerms;
    expect(rows()).toBe("30/60");
    expect(rows({ paymentTerms: " 28/35/42 " })).toBe("28/35/42");
    expect(rows({ paymentTerms: "" })).toBeNull();
  });

  it("lê os dias como o backend", () => {
    expect(paymentTermDays("90/30/60 DDL")).toEqual([30, 60, 90]);
    expect(paymentTermDays("À vista")).toEqual([0]);
    expect(paymentTermDays("boleto")).toBeNull();
    expect(paymentTermDays("30/900")).toBeNull();
  });

  it("explica o que a condição vira, e acusa a que não tem dias", () => {
    expect(paymentTermsHint("30/60").message).toContain("30/60 dias");
    expect(paymentTermsHint("a vista").message).toContain("à vista");
    expect(paymentTermsHint("boleto").error).toBe(true);
    expect(paymentTermsHint(null).error).toBe(false);
  });
});

describe("o que a leitura aprendeu da fábrica", () => {
  const CNPJ = "11222333000181";
  const noCnpj = (over: Partial<PdfImportFile> = {}) =>
    file({
      header: { ...file().header!, clientDocument: null },
      clientId: null,
      clientName: null,
      suggestedSellerId: null,
      ...over,
    });
  const learned = {
    id: "c9",
    name: "Mercado Bom Ltda",
    document: CNPJ,
  };

  it("a condição aprendida entra no lugar da lida, e o digitado vence", () => {
    const f = file({ suggestedPaymentTerms: "28/35/42" });
    expect(filePaymentTerms(f, withSuggestions(f, undefined))).toBe("28/35/42");
    expect(isSuggestedTerms(f, withSuggestions(f, undefined))).toBe(true);
    const typed = { paymentTerms: "45" };
    expect(filePaymentTerms(f, withSuggestions(f, typed))).toBe("45");
  });

  it("desfazer a condição volta à do PDF e não reaplica", () => {
    const f = file({ suggestedPaymentTerms: "28/35/42" });
    const undone = withSuggestions(f, undoTermsSuggestion(f));
    expect(filePaymentTerms(f, undone)).toBe("30/60");
    expect(isSuggestedTerms(f, undone)).toBe(false);
  });

  it("o cliente aprendido entra escolhido da carteira e libera o PDF", () => {
    const f = noCnpj({ suggestedClient: learned, suggestedSellerId: "s1" });
    const effective = withSuggestions(f, undefined);
    expect(effective).toMatchObject({ clientMode: "wallet", clientId: "c9" });
    expect(isSuggestedClient(f, effective)).toBe(true);
    expect(
      fileBlocker({ sellerId: null, status: "DELIVERED" }, f, effective)
    ).toBeNull();
  });

  it("mexer no cliente (ou desfazer) tira a sugestão", () => {
    const f = noCnpj({ suggestedClient: learned });
    const undone = withSuggestions(f, undoClientSuggestion());
    expect(undone?.clientId).toBeNull();
    expect(isSuggestedClient(f, undone)).toBe(false);
    const typed = withSuggestions(f, { clientMode: "typed" });
    expect(typed?.clientId).toBeUndefined();
  });

  it("PDF com cliente identificado ignora o cliente sugerido", () => {
    const f = file({ suggestedClient: learned });
    expect(withSuggestions(f, undefined)).toBeUndefined();
  });

  it("aplica em todos os PDFs sem perder os acertos", () => {
    const a = file({ id: "a", suggestedPaymentTerms: "28" });
    const b = file({ id: "b" });
    const all = applySuggestions([a, b], { b: { sellerId: "s2" } });
    expect(all).toEqual({ a: { paymentTerms: "28" }, b: { sellerId: "s2" } });
  });

  it("manda a condição de todos e o cliente só de quem não tinha CNPJ", () => {
    const a = file({ id: "a" });
    const b = noCnpj({ id: "b", suggestedClient: learned });
    const c = file({ id: "c" });
    const overrides = applySuggestions([a, b, c], {
      a: { paymentTerms: " 45 " },
    });
    expect(buildPdfCorrections([a, b, c], ["a", "b"], overrides)).toEqual([
      { fileId: "a", field: "PAYMENT_TERMS", value: "45" },
      { fileId: "b", field: "PAYMENT_TERMS", value: "30/60" },
      { fileId: "b", field: "CLIENT", value: CNPJ },
    ]);
  });
});

describe("fileReadingSigns", () => {
  const today = "2026-12-07";
  const priced = (unitPrice: string | null) => ({
    code: "A1",
    name: "Pote",
    quantity: "10",
    unitPrice,
    ipiRate: null,
  });

  it("leitura limpa não tem sinal", () => {
    expect(fileReadingSigns(file(), today)).toEqual([]);
  });

  it("só PDF lido tem sinal: lendo, falho ou importado ainda não se confere", () => {
    const blank = file({ header: { ...file().header!, orderNumber: null } });
    for (const status of ["PENDING", "FAILED", "IMPORTED"] as const)
      expect(fileReadingSigns({ ...blank, status }, today)).toEqual([]);
  });

  it("leitura conferida pela pessoa não tem sinal, mesmo com o que parecia errado", () => {
    const f = file({
      header: { ...file().header!, orderNumber: null, readingConfirmed: true },
    });
    expect(fileReadingSigns(f, today)).toEqual([]);
  });

  it("pedido sem número", () => {
    const f = file({ header: { ...file().header!, orderNumber: null } });
    expect(fileReadingSigns(f, today)).toEqual([
      "não achamos o número do pedido",
    ]);
  });

  it("data de hoje é suspeita: costuma ser a da impressão", () => {
    const f = file({ header: { ...file().header!, orderDate: today } });
    expect(fileReadingSigns(f, today)[0]).toMatch(/data de impressão/);
  });

  it("conta os itens sem preço, e diz quando nenhum veio", () => {
    expect(
      fileReadingSigns(file({ items: [priced("2.50"), priced(null)] }), today)
    ).toEqual(["1 item veio sem preço"]);
    expect(
      fileReadingSigns(file({ items: [priced(null), priced(null)] }), today)
    ).toEqual(["nenhum item veio com preço"]);
  });

  it("itens que não fecham com o subtotal do rodapé", () => {
    const base = file();
    const f = file({
      header: {
        ...base.header!,
        totals: { items: "99.00", ipi: null, st: null, total: null },
      },
    });
    const signs = fileReadingSigns(f, today);
    expect(signs).toHaveLength(1);
    expect(signs[0]).toMatch(/somam R\$\s30,00, mas o PDF diz R\$\s99,00/);
  });
});

describe("preço com impostos somados", () => {
  const today = "2026-12-07";
  const item = (priceTaxes: "PDF" | "PRODUCT" | "UNKNOWN" | null) => ({
    code: "A1",
    name: "Pote",
    quantity: "10",
    unitPrice: "1.00",
    ipiRate: null,
    printedPrice: priceTaxes ? "1.10" : null,
    priceTaxes,
  });

  it("sem item com impostos no preço, nada a dizer", () => {
    const f = file({ items: [item(null)] });
    expect(filePriceTaxesNote(f)).toBeNull();
    expect(fileReadingSigns(f, today)).toEqual([]);
  });

  it("diz de onde tiramos os impostos", () => {
    expect(filePriceTaxesNote(file({ items: [item("PDF")] }))).toMatch(
      /impostos somados.*que o próprio PDF traz/
    );
    expect(filePriceTaxesNote(file({ items: [item("PRODUCT")] }))).toMatch(
      /IPI do cadastro de cada produto/
    );
    expect(
      filePriceTaxesNote(file({ items: [item("PDF"), item("PRODUCT")] }))
    ).toMatch(/valores do PDF e, onde ele não dizia, pelo IPI do cadastro/);
  });

  it("o que não deu para tirar vira sinal de conferir, não aviso de feito", () => {
    const f = file({ items: [item("UNKNOWN"), item("UNKNOWN")] });
    expect(filePriceTaxesNote(f)).toBeNull();
    const signs = fileReadingSigns(f, today);
    expect(signs).toHaveLength(1);
    expect(signs[0]).toMatch(/^2 itens têm o preço com impostos somados/);
  });
});

describe("conferência PDF a PDF", () => {
  const defaults = { sellerId: null, status: "DELIVERED" as const };
  const ok = file({ id: "a" });
  const noSeller = file({ id: "b", suggestedSellerId: null });

  it("trava o próximo enquanto lê, quando não leu e quando falta acerto", () => {
    expect(pdfStepBlocker(defaults, file({ status: "PENDING" }))).toMatch(
      /Espere/
    );
    expect(pdfStepBlocker(defaults, file({ status: "FAILED" }))).toMatch(
      /exclua/
    );
    expect(pdfStepBlocker(defaults, noSeller)).toMatch(/Acerte o aviso/);
    expect(pdfStepBlocker(defaults, ok)).toBeNull();
  });

  it("o acerto feito no PDF destrava", () => {
    expect(pdfStepBlocker(defaults, noSeller, { sellerId: "s1" })).toBeNull();
  });

  it("aponta o primeiro PDF ainda não visto ou travado (1 = o primeiro)", () => {
    const open = [ok, noSeller, file({ id: "c" })];
    expect(firstPdfToCheck(open, new Set(["a", "b", "c"]), defaults, {})).toBe(
      2
    );
    expect(
      firstPdfToCheck(open, new Set(["a", "b"]), defaults, {
        b: { sellerId: "s1" },
      })
    ).toBe(3);
    expect(
      firstPdfToCheck(open, new Set(["a", "b", "c"]), defaults, {
        b: { sellerId: "s1" },
      })
    ).toBeNull();
  });
});
