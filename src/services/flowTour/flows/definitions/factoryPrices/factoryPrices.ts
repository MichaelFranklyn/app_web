import { FlowDefinition } from "../../../interface";
import { FACTORY_PRICES_FLOW } from "../../keys";
import { FLOW_ROUTES } from "../../routes";

// Tour da lista de tabelas de preço de uma fábrica.
export const factoryPricesFlow: FlowDefinition = {
  key: FACTORY_PRICES_FLOW,
  label: "Tour das tabelas de preço",
  description: "Como criar, importar e versionar as tabelas de preço.",
  group: "Catálogo e preços",
  route: FLOW_ROUTES.factoryPrices,
  version: 3,
  autoStart: true,
  steps: [
    {
      element: '[data-tour="prices-actions"]',
      title: "Nova tabela",
      description:
        "Aqui você escolhe de onde vêm os preços: a planilha da fábrica, orçamentos feitos com ela ou uma tabela vazia. Também dá para clonar uma que já existe para um reajuste.",
      side: "bottom",
      align: "end",
    },
    {
      element: '[data-tour="prices-table"]',
      requireSelector: '[data-tour="prices-row"]',
      title: "Suas tabelas",
      description:
        "Cada tabela versiona os preços por vigência (promoções, reajustes, histórico).",
      side: "top",
      align: "start",
    },
    {
      element: '[data-tour="prices-row"]',
      requireSelector: '[data-tour="prices-row"]',
      title: "Abrir uma tabela",
      description:
        "Clique em uma linha para entrar na tabela e lançar o preço de cada produto por nível comercial.",
      side: "top",
      align: "start",
    },
  ],
};
