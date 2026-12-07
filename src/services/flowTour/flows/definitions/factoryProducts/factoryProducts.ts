import { FlowDefinition } from "../../../interface";
import { FACTORY_PRODUCTS_FLOW } from "../../keys";
import { FLOW_ROUTES } from "../../routes";

// Tour do catálogo de produtos de uma fábrica.
export const factoryProductsFlow: FlowDefinition = {
  key: FACTORY_PRODUCTS_FLOW,
  label: "Tour do catálogo de produtos",
  description: "Como cadastrar, importar e revisar os produtos da fábrica.",
  group: "Catálogo e preços",
  route: FLOW_ROUTES.factoryProducts,
  version: 3,
  autoStart: true,
  steps: [
    {
      element: '[data-tour="products-actions"]',
      title: "Adicionar e importar produtos",
      description:
        "Cadastre um produto na mão em Novo produto. Em Mais ações você importa vários de uma planilha ou envia as fotos.",
      side: "bottom",
      align: "end",
    },
    {
      element: '[data-tour="products-search"]',
      title: "Achar um produto",
      description:
        "Busque pelo nome ou código. Ao lado, em Filtros, você recorta por categoria, unidade, situação e pelos produtos que precisam de atenção.",
      side: "bottom",
      align: "start",
    },
    {
      element: '[data-tour="products-filters"]',
      title: "Produtos que precisam de atenção",
      description:
        'Quando uma importação fica em dúvida (produto novo, sem preço ou com nível assumido), ele é marcado. Em Filtros, escolha "Precisa de atenção" para ver só esses e revisá-los.',
      side: "bottom",
      align: "end",
    },
    {
      element: '[data-tour="products-table"]',
      requireSelector: '[data-tour="products-row"]',
      title: "Catálogo",
      description:
        "Cada linha é um produto, com código, unidade e embalagem. A etiqueta âmbar avisa quando algo precisa de revisão.",
      side: "top",
      align: "start",
    },
    {
      element: '[data-tour="products-row"]',
      requireSelector: '[data-tour="products-row"]',
      title: "Abrir um produto",
      description:
        "Clique em uma linha para editar os dados do produto e os componentes (no caso de kits).",
      side: "top",
      align: "start",
    },
  ],
};
