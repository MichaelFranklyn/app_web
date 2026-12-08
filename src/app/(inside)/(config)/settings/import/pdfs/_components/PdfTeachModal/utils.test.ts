import { describe, expect, it } from "vitest";

import { PdfImportFile } from "../../interface";
import {
  answerPriceMarks,
  assignMark,
  dropPriceMarks,
  marksInput,
  nextOpenStep,
  priceQuestion,
  teachCandidate,
  teachReading,
  teachSteps,
  touchZoom,
  wordBox,
} from "./utils";

const file = (over: Partial<PdfImportFile> = {}): PdfImportFile =>
  ({
    id: "p1",
    fileName: "573.pdf",
    size: 1000,
    status: "READ",
    isStale: false,
    header: {
      clientDocument: null,
      clientName: null,
      orderDate: "2026-03-10",
      orderNumber: "573",
      invoiceNumber: null,
      paymentTerms: null,
      totals: { total: "30.00" },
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
        unitPrice: null,
        ipiRate: null,
      },
    ],
    unreadableRows: 0,
    error: null,
    createdAt: "2026-11-17T10:00:00Z",
    readAt: "2026-11-17T10:00:05Z",
    clientId: null,
    clientName: null,
    suggestedSellerId: null,
    ...over,
  }) as PdfImportFile;

const word = (left: number, top: number, text = "1") => ({
  text,
  left,
  right: left + 20,
  top,
  bottom: top + 10,
});

const price = (steps: ReturnType<typeof teachSteps>) =>
  steps.find((s) => s.field === "ITEM_PRICE")!;

describe("teachSteps", () => {
  it("segue cabeçalho, itens e rodapé, e cita o código do 1º item", () => {
    const steps = teachSteps(file());
    expect(steps.map((s) => s.field)).toEqual([
      "ORDER_NUMBER",
      "ORDER_DATE",
      "CLIENT_DOCUMENT",
      "CLIENT_CODE",
      "PAYMENT_TERMS",
      "INVOICE_NUMBER",
      "ITEM_QUANTITY",
      "ITEM_PRICE",
      "ITEM_GROSS_PRICE",
      "ITEMS_TOTAL",
      "IPI_TOTAL",
      "ORDER_TOTAL",
    ]);
    expect(price(steps).ask).toContain("(código A1)");
  });

  it("o preço avisa que vem a pergunta dos impostos; o total é o com", () => {
    const steps = teachSteps(file());
    expect(price(steps).hint).toMatch(/pergunta se esse preço/);
    expect(steps.at(-1)!.ask).toContain("com impostos");
  });

  it("o IPI pede o do 1º item, ou o total do rodapé", () => {
    const ipi = teachSteps(file()).find((s) => s.field === "IPI_TOTAL")!;
    expect(ipi.ask).toContain("IPI do 1º item (código A1)");
    expect(ipi.ask).toContain("fim do pedido");
    expect(ipi.hint).toContain("cadastro do produto");
  });

  it("sem item lido, não cita código", () => {
    expect(price(teachSteps(file({ items: [] }))).ask).not.toContain("(código");
  });
});

describe("teachReading", () => {
  const today = "2026-12-07";

  it("quantidade: conta os itens com quantidade; faltando, é suspeito", () => {
    expect(teachReading("ITEM_QUANTITY", file(), today)).toEqual({
      value: "2 de 2 itens com quantidade",
      isSuspect: false,
    });
    const zero = file({ items: [{ ...file().items![0], quantity: "0" }] });
    expect(teachReading("ITEM_QUANTITY", zero, today).isSuspect).toBe(true);
  });

  it("total dos itens: sem ele no PDF, vale a soma dos itens", () => {
    const priced = file({ items: [file().items![0]] });
    expect(teachReading("ITEMS_TOTAL", priced, today)).toEqual({
      value: expect.stringMatching(/^R\$\s25,00 \(soma dos itens\)$/),
      isSuspect: false,
    });
    // Item sem preço: a soma mentiria, então o sistema não achou.
    expect(teachReading("ITEMS_TOTAL", file(), today)).toEqual({
      value: null,
      isSuspect: true,
    });
  });

  it("o total dos itens e o IPI dizem o que fazer se o PDF não os traz", () => {
    const steps = teachSteps(file());
    for (const field of ["ITEMS_TOTAL", "IPI_TOTAL"])
      expect(steps.find((s) => s.field === field)!.hint).toMatch(
        /Não tem neste PDF/
      );
  });

  it("número lido não é suspeito; ausente é", () => {
    expect(teachReading("ORDER_NUMBER", file(), today)).toEqual({
      value: "573",
      isSuspect: false,
    });
    const noNumber = file({
      header: { ...file().header!, orderNumber: null },
    });
    expect(teachReading("ORDER_NUMBER", noNumber, today)).toEqual({
      value: null,
      isSuspect: true,
    });
  });

  it("data de hoje é suspeita (pode ser a de impressão)", () => {
    const printed = file({ header: { ...file().header!, orderDate: today } });
    const reading = teachReading("ORDER_DATE", printed, today);
    expect(reading.isSuspect).toBe(true);
    expect(reading.value).toBe("07/12/2026 (a data de hoje)");
    expect(teachReading("ORDER_DATE", file(), today).value).toBe("10/03/2026");
  });

  it("total em dinheiro", () => {
    const reading = teachReading("ORDER_TOTAL", file(), today);
    expect(reading.isSuspect).toBe(false);
    expect(reading.value).toMatch(/R\$\s30,00/);
  });

  it("CNPJ com máscara; campo de texto ausente é suspeito", () => {
    const withDoc = file({
      header: {
        ...file().header!,
        clientDocument: "11222333000181",
        paymentTerms: "30/60",
      },
    });
    expect(teachReading("CLIENT_DOCUMENT", withDoc, today).value).toBe(
      "11.222.333/0001-81"
    );
    expect(teachReading("PAYMENT_TERMS", withDoc, today).value).toBe("30/60");
    expect(teachReading("INVOICE_NUMBER", file(), today)).toEqual({
      value: null,
      isSuspect: true,
    });
  });

  it("preço conta os itens com preço", () => {
    expect(teachReading("ITEM_PRICE", file(), today)).toEqual({
      value: "1 de 2 itens com preço",
      isSuspect: true,
    });
  });
});

describe("teachReading do IPI", () => {
  const today = "2026-12-07";
  const items = (ipiRate: string | null) => [
    { code: "A1", name: "Pote", quantity: "10", unitPrice: "2.50", ipiRate },
  ];

  it("soma o IPI dos itens, e alíquota 0 é resposta", () => {
    expect(
      teachReading("IPI_TOTAL", file({ items: items("0") }), today)
    ).toEqual({
      value: "R$\u00a00,00 (soma do IPI dos itens)",
      isSuspect: false,
    });
    expect(
      teachReading("IPI_TOTAL", file({ items: items("10") }), today).value
    ).toBe("R$\u00a02,50 (soma do IPI dos itens)");
  });

  it("sem IPI no PDF, vale o do cadastro, sem alarme", () => {
    const reading = teachReading("IPI_TOTAL", file(), today);
    expect(reading).toMatchObject({ value: null, isSuspect: false });
    expect(reading.missing).toContain("cadastro do produto");
  });
});

describe("priceQuestion", () => {
  const check = {
    sample: "2,86",
    label: "+IPI+ST",
    labelHasTaxes: true,
    netLabel: "Vl Un.",
    netValue: "2,86",
  };

  it("coluna com impostos e a sem imposto ao lado: oferece a sem", () => {
    expect(priceQuestion(check)).toEqual({
      text: "Esse preço já tem IPI e ST somados. Usar o “Vl Un.” (R$ 2,86), que é sem impostos?",
      yes: "Sim, usar o “Vl Un.”",
      no: "Não, usar o que cliquei",
      offersNetColumn: true,
    });
  });

  it("coluna que não diz nada: pergunta direto", () => {
    const question = priceQuestion({
      ...check,
      label: "Preço",
      labelHasTaxes: false,
      netLabel: null,
      netValue: null,
    });
    expect(question.text).toBe("Esse preço já tem os impostos somados?");
    expect([question.no, question.yes]).toEqual([
      "Não, é sem impostos",
      "Sim, tem impostos",
    ]);
  });
});

describe("nextOpenStep", () => {
  const steps = teachSteps(file());

  it("pula os respondidos e dá a volta", () => {
    expect(nextOpenStep(steps, {}, null)).toBe("ORDER_NUMBER");
    expect(
      nextOpenStep(
        steps,
        { ORDER_NUMBER: null, ORDER_TOTAL: null },
        "ORDER_TOTAL"
      )
    ).toBe("ORDER_DATE");
  });

  it("nulo quando todos têm resposta (inclusive 'não tem')", () => {
    expect(
      nextOpenStep(
        steps,
        Object.fromEntries(steps.map((s) => [s.field, null])),
        "ORDER_TOTAL"
      )
    ).toBeNull();
  });
});

describe("assignMark", () => {
  it("a mesma palavra sai do campo anterior", () => {
    const mark = { page: 0, word: word(10, 20) };
    const marks = assignMark({ ORDER_NUMBER: mark }, "ORDER_TOTAL", mark);
    expect(marks).toEqual({ ORDER_TOTAL: mark });
  });

  it("a mesma posição em outra página é outra palavra", () => {
    const first = { page: 0, word: word(10, 20) };
    const other = { page: 1, word: word(10, 20) };
    const marks = assignMark({ ORDER_NUMBER: first }, "ORDER_TOTAL", other);
    expect(marks).toEqual({ ORDER_NUMBER: first, ORDER_TOTAL: other });
  });
});

describe("marksInput", () => {
  it("leva as caixas e deixa de fora o 'não tem'", () => {
    const w = word(10, 20);
    expect(
      marksInput({ ORDER_NUMBER: { page: 1, word: w }, ORDER_DATE: null })
    ).toEqual([
      {
        field: "ORDER_NUMBER",
        page: 1,
        left: 10,
        right: 30,
        top: 20,
        bottom: 30,
      },
    ]);
  });
});

describe("wordBox", () => {
  it("converte pontos em % da página", () => {
    expect(wordBox(word(100, 200), { width: 400, height: 800 })).toEqual({
      left: 25,
      top: 25,
      width: 5,
      height: 1.25,
    });
  });
});

describe("teachCandidate", () => {
  const words = [
    word(10, 10, "Pedido:"),
    word(60, 10, "573"),
    word(10, 30, "10/03/26"),
    word(10, 50, "2,50"),
    word(10, 70, "30,00"),
    word(10, 90, "30,00"),
  ];

  it("acha o número, a data de 2 dígitos e o preço do 1º item pelos dígitos", () => {
    expect(teachCandidate("ORDER_NUMBER", file(), words)?.left).toBe(60);
    expect(teachCandidate("ORDER_DATE", file(), words)?.top).toBe(30);
    expect(teachCandidate("ITEM_PRICE", file(), words)?.top).toBe(50);
  });

  it("no total repetido, fica com o último (o do rodapé)", () => {
    expect(teachCandidate("ORDER_TOTAL", file(), words)?.top).toBe(90);
  });

  it("casa milhar com ponto e vírgula decimal", () => {
    const big = file({
      header: {
        ...file().header!,
        totals: { ...file().header!.totals!, total: "4067.64" },
      },
    });
    const found = teachCandidate("ORDER_TOTAL", big, [word(1, 1, "4.067,64")]);
    expect(found?.text).toBe("4.067,64");
  });

  it("sem leitura ou sem palavra igual, não aponta nada", () => {
    const empty = file({ header: { ...file().header!, orderNumber: null } });
    expect(teachCandidate("ORDER_NUMBER", empty, words)).toBeNull();
    expect(
      teachCandidate("ORDER_NUMBER", file(), [word(1, 1, "999")])
    ).toBeNull();
  });
});

describe("touchZoom", () => {
  const page = (height: number) => ({
    width: 600,
    words: [word(0, 0), word(0, 0), word(0, 0)].map((w) => ({
      ...w,
      bottom: w.top + height,
    })),
  });

  it("amplia até a palavra típica ter 18px na caixa", () => {
    // 8pt numa página de 600pt mostrada em 300px: 4px → precisa de 4,5×, teto 4.
    expect(touchZoom(page(8), 300)).toBe(4);
    // 8pt em 600px: 8px → 2,25×.
    expect(touchZoom(page(8), 600)).toBeCloseTo(2.25);
  });

  it("nunca menos que o Aumentar de sempre", () => {
    expect(touchZoom(page(30), 600)).toBe(1.8);
    expect(touchZoom({ width: 600, words: [] }, 600)).toBe(1.8);
  });
});

describe("preço com impostos", () => {
  const gross = (over: Partial<PdfImportFile> = {}) =>
    teachReading("ITEM_GROSS_PRICE", file(over), "2026-12-07");

  it("o passo vem logo depois do preço e diz para que serve", () => {
    const steps = teachSteps(file());
    const index = steps.findIndex((s) => s.field === "ITEM_GROSS_PRICE");
    expect(steps[index - 1].field).toBe("ITEM_PRICE");
    expect(steps[index].ask).toContain("(código A1), já com IPI e ST");
    expect(steps[index].hint).toContain("ST do cadastro do produto");
  });

  it("sem preço com impostos lido: vale a ST do cadastro, sem alarme", () => {
    expect(gross()).toEqual({
      value: null,
      isSuspect: false,
      missing: "Não achou no PDF: vale a ST do cadastro do produto",
    });
  });

  it("conta os itens com o preço com impostos (o ensinado ou o impresso)", () => {
    const [a, b] = file().items!;
    expect(
      gross({
        items: [
          { ...a, grossPrice: "2.86" },
          { ...b, printedPrice: "3.10" },
        ],
      })
    ).toEqual({
      value: "2 de 2 itens com preço com impostos",
      isSuspect: false,
    });
    expect(gross({ items: [{ ...a, grossPrice: "2.86" }, b] }).isSuspect).toBe(
      true
    );
  });

  it("acha na página o valor do preço com impostos", () => {
    const [a, b] = file().items!;
    const words = [word(10, 10, "2,50"), word(40, 10, "2,86")];
    expect(
      teachCandidate(
        "ITEM_GROSS_PRICE",
        file({ items: [{ ...a, grossPrice: "2.86" }, b] }),
        words
      )
    ).toBe(words[1]);
  });

  const clicked = { page: 0, word: word(40, 10, "2,86") };
  const offer = priceQuestion({
    sample: "2,86",
    label: "+IPI+ST",
    labelHasTaxes: true,
    netLabel: "Vl Un.",
    netValue: "2,50",
  });
  const plain = priceQuestion({
    sample: "2,86",
    label: "Preço",
    labelHasTaxes: false,
    netLabel: null,
    netValue: null,
  });

  it("aceito o “Vl Un.”, o clicado já responde o passo com impostos", () => {
    const marks = { ITEM_PRICE: clicked };
    expect(answerPriceMarks(marks, offer, true)).toEqual({
      ITEM_PRICE: clicked,
      ITEM_GROSS_PRICE: clicked,
    });
  });

  it("recusado, pergunta direta ou passo já respondido: não mexe", () => {
    const marks = { ITEM_PRICE: clicked };
    expect(answerPriceMarks(marks, offer, false)).toBe(marks);
    expect(answerPriceMarks(marks, plain, true)).toBe(marks);
    const answered = { ...marks, ITEM_GROSS_PRICE: null };
    expect(answerPriceMarks(answered, offer, true)).toBe(answered);
  });

  it("refazer o preço tira junto o com impostos do mesmo clique", () => {
    const other = { page: 0, word: word(80, 10, "3,00") };
    expect(
      dropPriceMarks(
        { ITEM_PRICE: clicked, ITEM_GROSS_PRICE: clicked },
        "ITEM_PRICE"
      )
    ).toEqual({});
    expect(
      dropPriceMarks(
        { ITEM_PRICE: clicked, ITEM_GROSS_PRICE: other },
        "ITEM_PRICE"
      )
    ).toEqual({ ITEM_GROSS_PRICE: other });
    expect(
      dropPriceMarks(
        { ITEM_PRICE: clicked, ITEM_GROSS_PRICE: clicked },
        "ITEM_GROSS_PRICE"
      )
    ).toEqual({ ITEM_PRICE: clicked });
  });
});
