import {
  CalendarClock,
  ClipboardList,
  Contact,
  FileSpreadsheet,
  LayoutDashboard,
  LucideIcon,
  Package,
  Receipt,
  UserCog,
  Users,
} from "lucide-react";

export interface FactorySection {
  /** Segmento da rota, em `/factories/[id]/<segment>`. */
  segment: string;
  label: string;
  /** Uma frase dizendo o que se faz ali: aparece embaixo do título da tela. */
  description: string;
  icon: LucideIcon;
  feature?: "BULK_IMPORT";
  /** Âncora do tour guiado. */
  tourRoute?: string;
}

export interface FactorySectionGroup {
  /** Sem nome: a seção abre o menu sozinha. */
  label?: string;
  sections: FactorySection[];
}

/** O menu da fábrica: fonte única do menu interno, do título e da trilha. */
export const FACTORY_SECTION_GROUPS: FactorySectionGroup[] = [
  {
    sections: [
      {
        segment: "overview",
        label: "Visão geral",
        description: "As vendas e as condições combinadas com a fábrica.",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Vendas",
    sections: [
      {
        segment: "orders",
        label: "Pedidos",
        description: "Os pedidos feitos para esta fábrica.",
        icon: ClipboardList,
      },
      {
        segment: "clients",
        label: "Clientes",
        description: "Quem compra desta fábrica.",
        icon: Users,
      },
      {
        segment: "sellers",
        label: "Vendedores",
        description: "Quem vende os produtos desta fábrica.",
        icon: UserCog,
      },
    ],
  },
  {
    label: "Catálogo e preços",
    sections: [
      {
        segment: "products",
        label: "Produtos",
        description: "Os itens desta fábrica que você vende.",
        icon: Package,
        tourRoute: "factory-menu-products",
      },
      {
        segment: "price-lists",
        label: "Tabelas de preços",
        description: "As listas de preço e os níveis comerciais.",
        icon: Receipt,
        tourRoute: "factory-menu-prices",
      },
      {
        segment: "payment-terms",
        label: "Prazos",
        description: "Os prazos de pagamento que a fábrica aceita.",
        icon: CalendarClock,
      },
    ],
  },
  {
    label: "Cadastro",
    sections: [
      {
        // É daqui que sai o telefone do "Enviar à fábrica".
        segment: "contacts",
        label: "Contatos",
        description: "Quem atende você do lado da fábrica.",
        icon: Contact,
      },
      {
        // Modelo de importação só serve a quem pode importar.
        segment: "import-template",
        label: "Modelos de importação",
        description: "Como o sistema lê as planilhas e os PDFs desta fábrica.",
        icon: FileSpreadsheet,
        feature: "BULK_IMPORT",
      },
    ],
  },
];

const FACTORY_SECTIONS = FACTORY_SECTION_GROUPS.flatMap(
  (group) => group.sections
);

const pathSegments = (pathname: string, basePath: string): string[] =>
  pathname.startsWith(`${basePath}/`)
    ? pathname
        .slice(basePath.length + 1)
        .split("/")
        .filter(Boolean)
    : [];

/** A seção aberta, também dentro de um recurso dela (um produto, uma tabela). */
export const getActiveSection = (
  pathname: string,
  basePath: string
): FactorySection | undefined => {
  const [segment] = pathSegments(pathname, basePath);
  return FACTORY_SECTIONS.find((section) => section.segment === segment);
};

/** `true` na tela da seção; `false` num recurso dela, que tem cabeçalho próprio. */
export const isSectionRoot = (pathname: string, basePath: string): boolean =>
  pathSegments(pathname, basePath).length === 1;
