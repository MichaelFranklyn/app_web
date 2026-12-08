import { formatDate } from "@/utils/format/date";
import { formatMoney, maskCNPJ, maskCPF } from "@/utils/format/masks";

import { PdfImportFile, PdfOrderItem } from "../../interface";
import { fileItemsIpi, fileItemsTotal } from "../../utils";
import {
  PdfPriceCheck,
  PdfPriceQuestion,
  PdfTeachField,
  PdfTeachMark,
  PdfTeachMarks,
  PdfTeachReading,
} from "./interface";

export interface PdfTeachStep {
  field: PdfTeachField;
  /** Nome curto do campo, na lista e na etiqueta da palavra marcada. */
  label: string;
  /** A etiqueta sobre a palavra apontada, na página. */
  tag: string;
  /** O pedido do passo, sobre a página: o que clicar. */
  ask: string;
  /** O que fazer quando o PDF não traz o campo, sob o passo atual. */
  hint?: string;
}

/**
 * Os passos: tudo o que a leitura tira do PDF, na ordem em que o olho
 * percorre um pedido — cabeçalho, itens, rodapé. Se já se confere um campo,
 * confere-se todos; o que o PDF não traz sai no "Não tem neste PDF".
 */
export function teachSteps(file: PdfImportFile): PdfTeachStep[] {
  const first = file.items?.[0];
  const which = first?.code ? ` (código ${first.code})` : "";
  return [
    {
      field: "ORDER_NUMBER",
      tag: "Nº do pedido",
      label: "Número do pedido",
      ask: "Clique no número do pedido",
    },
    {
      field: "ORDER_DATE",
      tag: "Data",
      label: "Data do pedido",
      ask: "Clique na data em que o pedido foi feito",
    },
    {
      field: "CLIENT_DOCUMENT",
      tag: "CNPJ/CPF",
      label: "CNPJ/CPF do cliente",
      ask: "Clique no CNPJ ou CPF do cliente",
    },
    {
      field: "CLIENT_CODE",
      tag: "Código",
      label: "Código na fábrica",
      ask: "Clique no código que a fábrica dá ao cliente",
    },
    {
      field: "PAYMENT_TERMS",
      tag: "Condição",
      label: "Condição de pagamento",
      ask: "Clique na condição de pagamento (ex.: 30/60/90)",
    },
    {
      field: "INVOICE_NUMBER",
      tag: "Nota fiscal",
      label: "Nota fiscal",
      ask: "Clique no número da nota fiscal",
    },
    {
      field: "ITEM_QUANTITY",
      tag: "Quantidade",
      label: "Quantidade dos itens",
      ask: `Clique na quantidade pedida do 1º item${which}`,
    },
    {
      field: "ITEM_PRICE",
      tag: "Preço",
      label: "Preço dos itens",
      ask: `Clique no preço de 1 unidade do 1º item${which}`,
      hint: "Depois do clique, o sistema pergunta se esse preço já tem os impostos somados.",
    },
    {
      field: "ITEM_GROSS_PRICE",
      tag: "Preço com impostos",
      label: "Preço dos itens, com impostos",
      ask: `Clique no preço de 1 unidade do 1º item${which}, já com IPI e ST`,
      hint: "Com ele o sistema acha a ST de cada item. Se o PDF não mostra esse preço, toque em “Não tem neste PDF”: vale a ST do cadastro do produto.",
    },
    {
      field: "ITEMS_TOTAL",
      tag: "Total dos itens",
      label: "Total dos itens, sem impostos",
      ask: "Clique no total dos itens, sem impostos",
      hint: "Muitos PDFs não mostram esse total separado. Se não achar, toque em “Não tem neste PDF”: o sistema soma os itens.",
    },
    {
      field: "IPI_TOTAL",
      tag: "IPI",
      label: "IPI",
      ask: `Clique no IPI do 1º item${which}. Se o PDF só mostra o IPI no fim do pedido, clique nesse total.`,
      hint: "Se o PDF não mostra o IPI, toque em “Não tem neste PDF”: vale o IPI do cadastro do produto.",
    },
    {
      field: "ORDER_TOTAL",
      tag: "Total",
      label: "Total do pedido, com impostos",
      ask: "Clique no valor total do pedido, com impostos",
    },
  ];
}

const textReading = (value: string | null | undefined): PdfTeachReading =>
  value ? { value, isSuspect: false } : { value: null, isSuspect: true };

const moneyReading = (printed: string | null | undefined): PdfTeachReading => {
  const value = Number(printed);
  return printed != null && isFinite(value)
    ? { value: formatMoney(value), isSuspect: false }
    : { value: null, isSuspect: true };
};

/** O que a leitura tem hoje para o campo (nulo: não achou): é o que se confere. */
export function teachReading(
  field: PdfTeachField,
  file: PdfImportFile,
  today: string
): PdfTeachReading {
  const header = file.header;
  switch (field) {
    case "ORDER_NUMBER":
      return textReading(header?.orderNumber);
    case "ORDER_DATE": {
      const date = header?.orderDate;
      if (!date) return textReading(null);
      const isToday = date === today;
      return {
        value: `${formatDate(date)}${isToday ? " (a data de hoje)" : ""}`,
        isSuspect: isToday,
      };
    }
    case "CLIENT_DOCUMENT": {
      const document = header?.clientDocument;
      if (!document) return textReading(null);
      const isCpf = document.replace(/\D/g, "").length === 11;
      return textReading(isCpf ? maskCPF(document) : maskCNPJ(document));
    }
    case "CLIENT_CODE":
      return textReading(header?.clientCode);
    case "PAYMENT_TERMS":
      return textReading(header?.paymentTerms);
    case "INVOICE_NUMBER":
      return textReading(header?.invoiceNumber);
    case "ITEMS_TOTAL": {
      // Sem o total impresso, vale a soma dos itens: dizer "não achou" faria
      // a pessoa caçar no PDF um valor que muitos modelos não têm.
      if (header?.totals?.items != null)
        return moneyReading(header.totals.items);
      const sum = fileItemsTotal(file);
      return sum && sum.unpriced === 0
        ? {
            value: `${formatMoney(sum.total)} (soma dos itens)`,
            isSuspect: false,
          }
        : moneyReading(null);
    }
    case "IPI_TOTAL": {
      // O IPI de cada item, quando a leitura achou a coluna (alíquota 0
      // inclusive); senão o do rodapé; senão vale o do cadastro do produto.
      const fromItems = fileItemsIpi(file);
      if (fromItems != null)
        return {
          value: `${formatMoney(fromItems)} (soma do IPI dos itens)`,
          isSuspect: false,
        };
      if (header?.totals?.ipi != null) return moneyReading(header.totals.ipi);
      return {
        value: null,
        isSuspect: false,
        missing: "Não achou no PDF: vale o IPI do cadastro do produto",
      };
    }
    case "ORDER_TOTAL":
      return moneyReading(header?.totals?.total);
    case "ITEM_QUANTITY": {
      const items = file.items ?? [];
      const counted = items.filter((item) => Number(item.quantity) > 0).length;
      return {
        value: `${counted} de ${items.length} ${items.length === 1 ? "item" : "itens"} com quantidade`,
        isSuspect: counted < items.length,
      };
    }
    case "ITEM_PRICE": {
      const items = file.items ?? [];
      const priced = items.filter(
        (item) => item.unitPrice != null && isFinite(Number(item.unitPrice))
      ).length;
      return {
        value: `${priced} de ${items.length} ${items.length === 1 ? "item" : "itens"} com preço`,
        isSuspect: priced < items.length,
      };
    }
    case "ITEM_GROSS_PRICE": {
      const items = file.items ?? [];
      const grossed = items.filter(
        (item) => itemGrossPrice(item) != null
      ).length;
      if (!grossed)
        return {
          value: null,
          isSuspect: false,
          missing: "Não achou no PDF: vale a ST do cadastro do produto",
        };
      return {
        value: `${grossed} de ${items.length} ${items.length === 1 ? "item" : "itens"} com preço com impostos`,
        isSuspect: grossed < items.length,
      };
    }
  }
}

/** O preço com impostos do item: o da coluna ensinada, senão o impresso. */
const itemGrossPrice = (item: PdfOrderItem): string | null =>
  item.grossPrice ?? item.printedPrice ?? null;

/**
 * A pergunta depois do clique no preço. Se a coluna diz que tem impostos e a
 * linha traz a coluna sem eles, oferece essa; senão pergunta direto.
 */
export function priceQuestion(check: PdfPriceCheck): PdfPriceQuestion {
  if (check.labelHasTaxes && check.netLabel && check.netValue)
    return {
      text: `Esse preço já tem IPI e ST somados. Usar o “${check.netLabel}” (R$ ${check.netValue}), que é sem impostos?`,
      yes: `Sim, usar o “${check.netLabel}”`,
      no: "Não, usar o que cliquei",
      offersNetColumn: true,
    };
  return {
    text: "Esse preço já tem os impostos somados?",
    yes: "Sim, tem impostos",
    no: "Não, é sem impostos",
  };
}

/** O próximo passo ainda sem resposta depois de `from`; nulo se todos têm. */
export function nextOpenStep(
  steps: PdfTeachStep[],
  marks: PdfTeachMarks,
  from: PdfTeachField | null
): PdfTeachField | null {
  const start = from ? steps.findIndex((s) => s.field === from) + 1 : 0;
  const ordered = [...steps.slice(start), ...steps.slice(0, start)];
  return ordered.find((s) => !(s.field in marks))?.field ?? null;
}

/**
 * Aponta a palavra para o campo. A mesma palavra não serve a dois campos:
 * apontada de novo, sai do campo anterior.
 */
export function assignMark(
  marks: PdfTeachMarks,
  field: PdfTeachField,
  mark: PdfTeachMark
): PdfTeachMarks {
  const next: PdfTeachMarks = {};
  for (const [key, value] of Object.entries(marks) as [
    PdfTeachField,
    PdfTeachMark | null,
  ][]) {
    if (value && value.page === mark.page && sameWord(value.word, mark.word))
      continue;
    next[key] = value;
  }
  next[field] = mark;
  return next;
}

/**
 * A resposta da pergunta do preço. Aceita a coluna sem imposto, o preço
 * clicado é o com impostos: o passo dele fica respondido com o mesmo clique,
 * sem a pessoa apontar duas vezes a mesma palavra.
 */
export function answerPriceMarks(
  marks: PdfTeachMarks,
  question: PdfPriceQuestion,
  hasTaxes: boolean
): PdfTeachMarks {
  const price = marks.ITEM_PRICE;
  if (!hasTaxes || !question.offersNetColumn || !price) return marks;
  if ("ITEM_GROSS_PRICE" in marks) return marks;
  return { ...marks, ITEM_GROSS_PRICE: price };
}

/** Desfeito o preço, sai junto o "com impostos" que veio do mesmo clique. */
export function dropPriceMarks(
  marks: PdfTeachMarks,
  field: PdfTeachField
): PdfTeachMarks {
  const next = { ...marks };
  delete next[field];
  const price = marks.ITEM_PRICE;
  const gross = marks.ITEM_GROSS_PRICE;
  if (
    field === "ITEM_PRICE" &&
    price &&
    gross &&
    price.page === gross.page &&
    sameWord(price.word, gross.word)
  )
    delete next.ITEM_GROSS_PRICE;
  return next;
}

export const sameWord = (
  a: { left: number; top: number },
  b: { left: number; top: number }
) => a.left === b.left && a.top === b.top;

/** Os cliques no formato do `OrderPdfTeachMarkInput`; "não tem" não vai. */
export function marksInput(marks: PdfTeachMarks) {
  return (
    Object.entries(marks) as [PdfTeachField, PdfTeachMark | null][]
  ).flatMap(([field, mark]) =>
    mark
      ? [
          {
            field,
            page: mark.page,
            left: mark.word.left,
            right: mark.word.right,
            top: mark.word.top,
            bottom: mark.word.bottom,
          },
        ]
      : []
  );
}

/** A caixa da palavra em % da página: a sobreposição acompanha o zoom. */
export function wordBox(
  word: { left: number; right: number; top: number; bottom: number },
  page: { width: number; height: number }
) {
  return {
    left: (word.left / page.width) * 100,
    top: (word.top / page.height) * 100,
    width: ((word.right - word.left) / page.width) * 100,
    height: ((word.bottom - word.top) / page.height) * 100,
  };
}

const digits = (text: string) => text.replace(/\D/g, "");

const moneyDigits = (printed: string | null | undefined): string[] => {
  const value = Number(printed);
  return printed != null && isFinite(value) ? [digits(value.toFixed(2))] : [];
};

const textDigits = (text: string | null | undefined): string[] => {
  const only = digits(text ?? "");
  return only ? [only] : [];
};

/** "10.000" no banco sai "10" no PDF: compara o número, não o texto. */
const quantityDigits = (quantity: string | null | undefined): string[] =>
  quantity ? textDigits(String(Number(quantity))) : [];

/** Os dígitos que a leitura de hoje imprimiria no PDF para o campo. */
function readDigits(field: PdfTeachField, file: PdfImportFile): string[] {
  const header = file.header;
  switch (field) {
    case "ORDER_NUMBER":
      return textDigits(header?.orderNumber);
    case "ORDER_DATE": {
      const [year, month, day] = (header?.orderDate ?? "").split("-");
      if (!year || !month || !day) return [];
      return [`${day}${month}${year}`, `${day}${month}${year.slice(2)}`];
    }
    case "CLIENT_DOCUMENT":
      return textDigits(header?.clientDocument);
    case "CLIENT_CODE":
      return textDigits(header?.clientCode);
    case "PAYMENT_TERMS":
      return textDigits(header?.paymentTerms);
    case "INVOICE_NUMBER":
      return textDigits(header?.invoiceNumber);
    case "ITEMS_TOTAL":
      return moneyDigits(header?.totals?.items);
    case "IPI_TOTAL":
      return moneyDigits(header?.totals?.ipi);
    case "ORDER_TOTAL":
      return moneyDigits(header?.totals?.total);
    case "ITEM_QUANTITY":
      return quantityDigits(
        file.items?.find((item) => Number(item.quantity) > 0)?.quantity
      );
    case "ITEM_PRICE":
      return moneyDigits(
        file.items?.find((item) => item.unitPrice != null)?.unitPrice
      );
    case "ITEM_GROSS_PRICE":
      return moneyDigits(
        file.items?.map(itemGrossPrice).find((price) => price != null)
      );
  }
}

/** Os totais vêm no rodapé: entre repetidos, vale o último. */
const FOOTER_FIELDS: PdfTeachField[] = [
  "ITEMS_TOTAL",
  "IPI_TOTAL",
  "ORDER_TOTAL",
];

/**
 * A palavra da página que bate com o que o sistema leu para o campo: é para
 * onde o PDF rola quando o passo abre (no celular, ampliado, o valor podia
 * estar fora da vista). Compara só os dígitos — "4.067,64" e "4067.64" são o
 * mesmo número. Os totais costumam vir no rodapé: entre repetidos, vale o último.
 */
export function teachCandidate<Word extends { text: string }>(
  field: PdfTeachField,
  file: PdfImportFile,
  words: Word[]
): Word | null {
  const wanted = readDigits(field, file);
  if (!wanted.length) return null;
  const matches = words.filter((word) => wanted.includes(digits(word.text)));
  if (!matches.length) return null;
  return FOOTER_FIELDS.includes(field)
    ? matches[matches.length - 1]
    : matches[0];
}

/**
 * Quanto ampliar a página para que a palavra típica fique com pelo menos
 * `minPx` de altura na largura `boxWidth` — o alvo de toque (com a folga de
 * 3px de cada lado) passa de 24px. Nunca menos que `floor` (o "Aumentar" de
 * sempre) nem mais que 4×.
 */
export function touchZoom(
  page: { width: number; words: { top: number; bottom: number }[] },
  boxWidth: number,
  { minPx = 18, floor = 1.8 } = {}
) {
  const heights = page.words
    .map((word) => word.bottom - word.top)
    .filter((height) => height > 0)
    .sort((a, b) => a - b);
  if (!heights.length || boxWidth <= 0 || page.width <= 0) return floor;
  const median = heights[Math.floor(heights.length / 2)];
  const atFit = (median / page.width) * boxWidth;
  return Math.min(4, Math.max(floor, minPx / atFit));
}
