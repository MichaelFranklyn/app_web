import { FlowDefinition } from "../../../interface";
import { FACTORY_DETAIL_FLOW } from "../../keys";
import { FLOW_ROUTES } from "../../routes";

// Tour da página de uma fábrica. Dispara sozinho na 1ª vez que se abre qualquer
// fábrica (guard por flow_key, não por id).
export const factoryDetailFlow: FlowDefinition = {
  key: FACTORY_DETAIL_FLOW,
  label: "Tour da página da fábrica",
  description: "Veja onde ficam catálogo, tabelas de preço e impostos.",
  group: "Páginas de detalhe",
  route: FLOW_ROUTES.factoryDetail,
  version: 2,
  autoStart: true,
  steps: [
    {
      // Os botões só existem na Visão geral; nas outras telas o passo é pulado.
      element: '[data-tour="factory-detail-actions"]',
      requireSelector: '[data-tour="factory-detail-actions"]',
      title: "Editar ou remover",
      description:
        "Aqui você edita o vínculo com a fábrica (comissão, contrato). Para remover o vínculo, use Mais ações.",
      side: "bottom",
      align: "end",
    },
    {
      element: '[data-tour="factory-menu"]',
      title: "Menu da fábrica",
      description:
        "Tudo desta fábrica está neste menu: vendas, produtos, preços e cadastro.",
      side: "right",
      align: "start",
    },
    {
      element: '[data-tour-route="factory-menu-products"]',
      title: "Produtos (catálogo)",
      description:
        "Em Produtos fica o catálogo da fábrica — os itens que você vende.",
      side: "right",
      align: "center",
    },
    {
      element: '[data-tour-route="factory-menu-prices"]',
      title: "Tabelas de preço",
      description:
        "Aqui ficam as listas de preço, os níveis comerciais e os impostos.",
      side: "right",
      align: "center",
    },
  ],
};
