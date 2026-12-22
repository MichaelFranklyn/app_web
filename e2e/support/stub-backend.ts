import { createServer, type Server } from "node:http";
import { emptyConnection, FAKE_JWT, loginSuccess } from "./graphql";

/**
 * Stub GraphQL mínimo para satisfazer as queries SERVER-SIDE do Next
 * (executeServerQueries em clients/page.tsx e sellers/page.tsx). O `page.route`
 * do Playwright só intercepta requisições do browser; chamadas feitas pelo
 * servidor Next ao backend escapam dele e quebrariam o SSR sem este stub.
 *
 * As chamadas do browser continuam controladas por `mockGraphql` em cada teste;
 * este servidor responde apenas ao que o servidor Next busca ao renderizar.
 */
/** Envelope padrão das respostas do backend (status/code/message/data). */
const dataResponse = (data: unknown) => ({
  status: true,
  code: 200,
  message: "ok",
  data,
});

/**
 * Resposta canned: o objeto `data` direto ou uma função das variables.
 *
 * A forma em função existe para as telas cujo CAMINHO DE ERRO é server-side e,
 * portanto, fora do alcance do `page.route` — o pedido do portal, por exemplo,
 * decide entre a ficha e o "não encontrado" ainda no servidor. Sem variar a
 * resposta por id, esse segundo caminho não teria como ser exercitado.
 */
type SsrHeaders = Record<string, string | string[] | undefined>;

type SsrResponse =
  | unknown
  | ((variables: Record<string, unknown>, headers: SsrHeaders) => unknown);

/** Token do link de resposta da rota, como ele chega ao backend. */
const visitToken = (headers: SsrHeaders): string =>
  String(headers["x-visit-token"] ?? "");

/** Token do portal do cliente, como ele chega ao backend. */
const portalToken = (headers: SsrHeaders): string =>
  String(headers["x-portal-token"] ?? "");

/** O endereço do portal que o spec usa para provar a tela de link morto. */
export const EXPIRED_PORTAL_TOKEN = "token-do-portal-expirado";

/** O endereço que o spec usa para provar a tela de link morto. */
export const EXPIRED_VISIT_TOKEN = "token-de-resposta-expirado";

/** O endereço que o spec usa para a folha da SEMANA (paradas de dois dias). */
export const WEEK_VISIT_TOKEN = "token-de-resposta-da-semana";

const WEEK_STOPS = [
  { id: "wk-1", date: "2026-09-21", clientName: "Depósito Central" },
  { id: "wk-2", date: "2026-09-23", clientName: "Casa do Construtor" },
].map((stop, index) => ({
  ...stop,
  plannedOrder: index + 1,
  contactType: "IN_PERSON",
  clientAlias: null,
  clientCity: "Salvador",
  clientState: "BA",
  factoryNames: ["Fábrica Alfa"],
  status: "PENDING",
  outcome: null,
  notes: null,
  hasLinkedOrder: false,
}));

/** Último "Enviar ao representante" recebido (ver `RequestPortalQuote`). */
let lastPortalQuoteEcho: string | null = null;

/** O pedido enviado pelo portal que o stub conhece. */
const SENT_PORTAL_ORDER = {
  id: "sent-1",
  number: 42,
  createdAt: "2026-11-10T13:30:00+00:00",
  factoryName: "Fábrica Alfa",
  status: "DRAFT",
  totalAmount: "480.0000",
  ipiAmount: "0.0000",
  taxAmount: "0.0000",
  itemCount: 1,
  seenBySellerAt: null,
  clientRequestNote: null,
  sellerName: "Vendedor Teste",
  sellerEmail: "vendedor@teste.com",
  sellerPhone: "11999990000",
};

/** O perfil do portal com link válido (a tela normal). */
const PORTAL_PROFILE_OK = {
  portalProfile: {
    status: true,
    code: 200,
    message: "ok",
    data: {
      clientName: "Loja do Cliente",
      clientCity: "Salvador",
      clientState: "BA",
      companyName: "Empresa Teste",
      companyLogoUrl: null,
      canRequestReplenishment: true,
    },
  },
};

const SSR_RESPONSES: Record<string, SsrResponse> = {
  // Listas de topo agora buscam a 1ª página no SERVIDOR (SSR-seed do useTableData,
  // ver [[project_ssr_list_apollo_cache_seed]]). O stub devolve connection VAZIO:
  // o seed só semeia com linhas de verdade, então com vazio o cliente busca e os
  // mocks de browser (page.route) assumem — o comportamento que os specs esperam.
  Users: { users_list: emptyConnection() },
  Sellers: { sellers_list: emptyConnection() },
  Clients: { clients_list: emptyConnection() },
  ClientNetworks: { client_networks: emptyConnection() },
  CompanyFactories: { company_factories_list: emptyConnection() },
  Orders: { orders_list: emptyConnection() },
  // A fila de atendimentos segue o mesmo SSR-seed das listas de topo.
  ClientSupportCases: { support_cases: emptyConnection() },

  // O DASHBOARD passou a buscar no servidor: os vendedores (para já abrir com
  // um escolhido, em vez de esperar a lista para só então perguntar os números)
  // e as três consultas do painel. Vazio de propósito, como os demais seeds — o
  // `page.route` de cada spec continua mandando no que a tela mostra.
  DashboardSellers: { dashboard_sellers: emptyConnection() },
  OrdersByPeriod: { orders_by_period: emptyConnection() },
  RecentOrders: { recent_orders: emptyConnection() },
  CompanyClientsCount: { company_clients_count: emptyConnection() },
  SchedulesByPeriod: { schedules_by_period: emptyConnection() },

  // O índice de catálogos conta os cinco no servidor para mostrar o tamanho de
  // cada um no card. Zeros aqui: nenhum spec do índice depende do número.
  SettingsCatalogCounts: {
    categories: { totalCount: 0 },
    units: { totalCount: 0 },
    labels: { totalCount: 0 },
    segments: { totalCount: 0 },
    taxRules: { totalCount: 0 },
  },

  // O DETALHE do pedido também busca no servidor (detalhe + itens em paralelo,
  // para o cliente não encadear uma query depois da outra). Mesma ideia das
  // listas: vazio aqui, e o `page.route` de cada spec continua mandando no que
  // a tela mostra.
  OrderDetail: {
    order: { status: true, code: 200, message: "ok", data: null },
  },
  OrderItems: { orderItems: emptyConnection() },

  // A ficha da empresa passou a ser buscada no SERVIDOR (SSR-seed do
  // /settings/company). `data: null` porque o seed só semeia com conteúdo: o
  // cliente busca normalmente e o `page.route` de cada spec manda no que a tela
  // mostra — o mesmo arranjo das listas acima.
  MyCompany: {
    my_company: { status: true, message: "ok", data: null },
  },

  // O plano COM os limites (a tela /settings/plan) também passou a ser buscado
  // no servidor. Vazio de propósito, como os demais seeds: o cliente busca e o
  // `page.route` de cada spec manda no que a tela mostra.
  MyPlan: {
    myPlan: { status: true, code: 200, message: "ok", data: null },
  },

  // A casca do gestor pergunta no servidor se a empresa ainda está na
  // configuração inicial (item "Configuração inicial" no menu + redirecionamento).
  // `false` = empresa já configurada: os specs abrem direto na tela que testam.
  // Os passos voltam vazios — sem passos, a página de um passo não redireciona.
  CompanySetupPending: { companySetupPending: false },
  CompanySetupSteps: { companySetupProgress: { data: null } },

  // O seletor de escritório da topbar (multi-escritório) roda a query também
  // no servidor. Lista vazia = um escritório só, sem convites: a topbar mostra
  // só o selo — o mesmo default do mock do cliente (`SHELL_DEFAULTS`).
  MyCompanies: {
    myCompanies: { status: true, message: "ok", data: [] },
  },

  // Auth via BFF: login/change-password agora rodam a mutation no SERVIDOR
  // (rota /api/session), fora do alcance do page.route do browser — então o stub
  // precisa respondê-las como qualquer fetch SSR do Next.
  Login: loginSuccess(),
  // Rede do dono do pedido: só é consultada quando o cookie não traz o
  // `sellerId` (sessão antiga) — ver `resolveOwnSellerId` em orders/page.tsx.
  MySellerProfileId: {
    mySellerProfile: { status: true, data: { id: "seller-1" } },
  },
  ResetPassword: {
    resetPassword: {
      status: true,
      code: 200,
      message: "ok",
      data: {
        accessToken: FAKE_JWT,
        refreshToken: FAKE_JWT,
        userName: "Vendedor Teste",
        companyName: "Empresa Teste",
        role: "SELLER",
      },
    },
  },
  // Troca da própria senha: também passa pela rota /api/session, porque o
  // token novo desta sessão vai para o cookie httpOnly no servidor.
  UpdateMyPassword: {
    updateMyPassword: {
      status: true,
      code: 200,
      message: "Senha atualizada.",
      data: { accessToken: FAKE_JWT },
    },
  },
  // Cadastro da empresa. Como o login, roda no SERVIDOR (rota /api/session) e
  // abre a sessão pelo mesmo caminho — por isso a resposta vive aqui, e não no
  // `page.route` do spec. O nome da operação é `registerCompany` (minúsculo),
  // como está escrito no documento.
  registerCompany: {
    registerCompany: {
      status: true,
      code: 200,
      message: "ok",
      data: {
        accessToken: FAKE_JWT,
        refreshToken: FAKE_JWT,
        userId: "user-novo-1",
        userName: "Dono Novo",
        companyName: "Empresa Nova",
        role: "OWNER",
      },
    },
  },
  // Queries do SHELL (topbar/sidebar/tour). Não são SSR do Next: são do browser,
  // mas passam pelo BFF (/api/graphql), então chegam aqui em todo spec que não
  // as declara no mockGraphql — por ex. os specs do hub de /settings, que não
  // mockam nada porque a página é estática.
  MyUnreadNotificationsCount: {
    myUnreadNotificationsCount: { status: true, data: 0 },
  },
  // O sino busca a lista pelo BFF (browser), mas a resposta precisa existir
  // aqui para os specs que não a declaram.
  MyNotifications: { my_notifications: emptyConnection() },
  // A tela de oportunidades faz a leitura inteira no SERVIDOR. `data: null` porque o
  // seed só semeia com conteúdo: o cliente busca e o `page.route` de cada spec
  // manda no que a tela mostra.
  MyOpportunities: {
    myInsights: { status: true, code: 200, message: "ok", data: null },
  },
  // A central de pendências lê a 1ª página no SERVIDOR. Mesma regra das
  // oportunidades: `data: null` não semeia, e quem manda na tela é o spec.
  MyPendingItems: {
    myPendingItems: { status: true, code: 200, message: "ok", data: null },
  },
  // O plano da empresa é lido no SERVIDOR, no layout de `(inside)`: é ele que
  // decide quais itens a sidebar tem. Sem esta resposta, todo spec de tela
  // interna rodaria como se a empresa não tivesse contratado nada, e o menu
  // sairia sem Rotina, Comissões nem Metas.
  MyPlanFeatures: {
    myPlan: {
      status: true,
      code: 200,
      message: "ok",
      data: {
        code: "corporate",
        label: "Corporativo",
        features: [
          "ROUTINES",
          "ANALYTICS",
          "REPORTS",
          "BULK_IMPORT",
          "GOALS",
          "COMMISSIONS",
          "NOTIFICATIONS",
        ],
      },
    },
  },
  // Portal do cliente: TODAS as telas são SSR (não há Apollo no navegador lá),
  // então cada query e a mutation do estoque precisam de resposta aqui — o
  // `page.route` do spec não alcança nenhuma delas.
  // Responde pelo TOKEN (como a `VisitResponseForm`): é o que deixa o spec
  // provar o `LinkExpired` do layout de `/p/[token]`.
  PortalProfile: (_variables: Record<string, unknown>, headers: SsrHeaders) =>
    portalToken(headers) === EXPIRED_PORTAL_TOKEN
      ? {
          portalProfile: {
            status: false,
            code: 401,
            message: "Este link não é mais válido.",
            data: null,
          },
        }
      : PORTAL_PROFILE_OK,
  PortalPurchaseSummary: {
    portalPurchaseSummary: {
      status: true,
      code: 200,
      message: "ok",
      data: {
        totalAmount: "5000.0000",
        orderCount: 2,
        averageTicket: "2500.0000",
        months: [
          { month: "2026-07-01", amount: "2000.0000", orderCount: 1 },
          { month: "2026-08-01", amount: "3000.0000", orderCount: 1 },
        ],
        factories: [
          { factoryName: "Fábrica Alfa", amount: "3000.0000", orderCount: 1 },
          { factoryName: "Fábrica Beta", amount: "2000.0000", orderCount: 1 },
        ],
      },
    },
  },
  // Único por VARIÁVEIS: o portal decide entre a ficha e o "não encontrado"
  // ainda no servidor, e pedido de outro cliente chega aqui igual a pedido
  // inexistente (o backend responde 404 para os dois de propósito).
  PortalOrder: (variables: Record<string, unknown>) =>
    variables.id !== "order-portal-1"
      ? {
          portalOrder: {
            status: false,
            code: 404,
            message: "não encontrado",
            data: null,
          },
        }
      : {
          portalOrder: {
            status: true,
            code: 200,
            message: "ok",
            data: {
              id: "order-portal-1",
              number: 428,
              orderDate: "2026-08-01",
              factoryName: "Fábrica Alfa",
              totalAmount: "3000.0000",
              ipiAmount: "0.0000",
              status: "DELIVERED",
              invoicedAt: "2026-08-05",
              deliveredAt: "2026-08-10",
              estimatedDeliveryDate: null,
              paymentTermName: "30/60",
              taxAmount: "0.0000",
              freightType: null,
              sellerName: null,
              sellerEmail: null,
              sellerPhone: null,
              items: [
                {
                  id: "item-1",
                  productName: "Torneira Teste",
                  sku: "SKU-1",
                  quantity: "12.0000",
                  unitPrice: "250.0000",
                  subtotal: "3000.0000",
                  ipiAmount: "0.0000",
                  ipiRate: "0.0000",
                  taxAmount: "0.0000",
                  unitPriceWithTax: "250.0000",
                },
              ],
              installments: [
                {
                  sequence: 1,
                  amount: "1500.0000",
                  dueDate: "2026-09-05",
                  status: "PENDING",
                  paidAt: null,
                },
                {
                  sequence: 2,
                  amount: "1500.0000",
                  dueDate: "2026-10-05",
                  status: "PAID",
                  paidAt: "2026-10-01",
                },
              ],
            },
          },
        },
  PortalStock: {
    portalStock: {
      status: true,
      code: 200,
      message: "ok",
      data: [
        {
          productId: "prod-1",
          productName: "Torneira Teste",
          sku: "SKU-1",
          factoryName: "Fábrica Alfa",
          lastPurchaseDate: "2026-08-01",
          estimatedStockoutDate: "2026-08-20",
          daysRemaining: 5,
          lastReportedAt: null,
        },
        {
          productId: "prod-2",
          productName: "Sifão Teste",
          sku: "SKU-2",
          factoryName: "Fábrica Beta",
          lastPurchaseDate: "2026-07-01",
          estimatedStockoutDate: null,
          daysRemaining: null,
          lastReportedAt: null,
        },
      ],
    },
  },
  SubmitPortalStock: {
    submitPortalStock: {
      status: true,
      code: 200,
      message: "Obrigado! Seu representante já vê essa informação.",
    },
  },
  PortalReplenishment: {
    portalReplenishment: {
      status: true,
      code: 200,
      message: "ok",
      data: {
        horizonDays: 15,
        items: [
          {
            productId: "prod-repor-1",
            productName: "Torneira Teste",
            sku: "SKU-1",
            factoryId: "fab-alfa",
            factoryName: "Fábrica Alfa",
            imageUrl: null,
            daysRemaining: 3,
            lastPurchaseDate: "2026-08-01",
            suggestedQuantity: "24.0000",
            saleMultiple: "12.0000",
            pendingQuantity: null,
            estimatedUnitPrice: "15.00",
            estimatedUnitPriceWithTax: "16.50",
            isPromo: false,
            lastUnitPrice: "14.20",
          },
          {
            productId: "prod-repor-2",
            productName: "Sifão Teste",
            sku: "SKU-2",
            factoryId: "fab-beta",
            factoryName: "Fábrica Beta",
            imageUrl: null,
            daysRemaining: -2,
            lastPurchaseDate: "2026-07-10",
            suggestedQuantity: "6.0000",
            saleMultiple: null,
            pendingQuantity: "6.0000",
            estimatedUnitPrice: null,
            estimatedUnitPriceWithTax: null,
            isPromo: false,
            lastUnitPrice: null,
          },
        ],
      },
    },
  },
  // Ecoa o que chegou: a Server Action sai do servidor do Next, e o spec não
  // tem como espiar a requisição. A mensagem diz QUAIS produtos vieram e com
  // que quantidade — é o que prova que só o marcado foi enviado.
  RequestPortalReplenishment: (variables: Record<string, unknown>) => {
    const items =
      ((variables.input as { items?: unknown[] } | undefined)?.items as
        | Array<{ productId: string; quantity: string }>
        | undefined) ?? [];
    return {
      requestPortalReplenishment: {
        status: true,
        code: 200,
        message: `Recebido: ${items
          .map((item) => `${item.productId}=${item.quantity}`)
          .join(", ")}`,
      },
    };
  },
  // Orçamento livre: responde à busca (`search`) e à fábrica (`factoryId`)
  // para o spec provar que as duas chegam ao servidor. Preço sempre vem: o
  // estimado e o da última compra.
  PortalCatalog: (variables: Record<string, unknown>) => {
    const all = [
      {
        productId: "prod-cat-1",
        productName: "Registro Teste",
        sku: "REG-1",
        factoryId: "fab-alfa",
        factoryName: "Fábrica Alfa",
        imageUrl: null,
        suggestedQuantity: "10.0000",
        saleMultiple: "10.0000",
        pendingQuantity: null,
        lastPurchaseDate: null,
        estimatedUnitPrice: "9.90",
        estimatedUnitPriceWithTax: "9.90",
        isPromo: true,
        lastUnitPrice: null,
      },
      {
        productId: "prod-cat-2",
        productName: "Chuveiro Teste",
        sku: "CHU-1",
        factoryId: "fab-beta",
        factoryName: "Fábrica Beta",
        imageUrl: null,
        suggestedQuantity: "1.0000",
        saleMultiple: null,
        pendingQuantity: "2.0000",
        lastPurchaseDate: "2026-07-10",
        estimatedUnitPrice: null,
        estimatedUnitPriceWithTax: null,
        isPromo: false,
        lastUnitPrice: "120.00",
      },
    ];
    const search = String(variables.search ?? "").toLowerCase();
    const factoryId = (variables.factoryId as string | null) ?? null;
    const factories = [
      { factoryId: "fab-alfa", name: "Fábrica Alfa" },
      { factoryId: "fab-beta", name: "Fábrica Beta" },
    ];
    const known = factories.some((f) => f.factoryId === factoryId);
    const items = all
      .filter(
        (item) => !search || item.productName.toLowerCase().includes(search)
      )
      .filter((item) => !known || item.factoryId === factoryId);
    return {
      portalCatalog: {
        status: true,
        code: 200,
        message: "ok",
        data: {
          total: items.length,
          page: 1,
          pageSize: 30,
          factoryId: known ? factoryId : null,
          factories,
          items,
        },
      },
    };
  },
  // Ecoa itens e recado — mesmo motivo da reposição. O desconto segue no eco
  // para o spec provar que a tela não o manda mais.
  RequestPortalQuote: (variables: Record<string, unknown>) => {
    const input =
      (variables.input as
        | {
            items?: Array<{ productId: string; quantity: string }>;
            discountPercent?: string;
            note?: string;
          }
        | undefined) ?? {};
    const items = (input.items ?? [])
      .map((item) => `${item.productId}=${item.quantity}`)
      .join(", ");
    // O envio redireciona para a tela do pedido enviado: o eco fica guardado
    // e volta como "recado" lá — é o que prova, na tela de destino, o que foi
    // enviado.
    lastPortalQuoteEcho = `Orçamento: ${items}; desconto=${input.discountPercent ?? "-"}; recado=${input.note ?? "-"}`;
    return {
      requestPortalQuote: {
        status: true,
        code: 200,
        message: lastPortalQuoteEcho,
        data: { orderIds: [SENT_PORTAL_ORDER.id] },
      },
    };
  },
  PortalSentOrders: () => ({
    portalSentOrders: {
      total: 1,
      page: 1,
      limit: 10,
      data: [{ ...SENT_PORTAL_ORDER, clientRequestNote: lastPortalQuoteEcho }],
    },
  }),
  PortalSentOrdersSummary: () => ({
    portalSentOrdersSummary: {
      status: true,
      code: 200,
      message: "",
      data: { total: 1, waiting: 1, seen: 0, ordered: 0, cancelled: 0 },
    },
  }),
  // Pedido de outro cliente ou inexistente: data nula (a tela mostra o
  // "não encontrado").
  PortalSentOrder: (variables: Record<string, unknown>) => ({
    portalSentOrder: {
      data:
        variables.id === SENT_PORTAL_ORDER.id
          ? {
              ...SENT_PORTAL_ORDER,
              clientRequestNote: lastPortalQuoteEcho,
              items: [
                {
                  id: "sent-item-1",
                  productName: "Torneira Teste",
                  sku: "SKU-1",
                  quantity: "24.0000",
                  unitPrice: "20.0000",
                  subtotal: "480.0000",
                  ipiAmount: "0.0000",
                },
              ],
            }
          : null,
    },
  }),
  // Folha de resposta da rota do dia (`/r/[token]`): SSR puro, como o portal.
  // Responde pelo TOKEN, e não por variável, porque é assim que a página
  // autentica — é o que permite o spec provar a tela de link morto.
  VisitResponseForm: (
    _variables: Record<string, unknown>,
    headers: SsrHeaders
  ) =>
    visitToken(headers) === EXPIRED_VISIT_TOKEN
      ? {
          visitResponseForm: {
            status: false,
            code: 401,
            message: "Este link não é mais válido.",
            data: null,
          },
        }
      : visitToken(headers) === WEEK_VISIT_TOKEN
        ? {
            visitResponseForm: {
              status: true,
              code: 200,
              message: "ok",
              data: {
                date: "2026-09-21",
                endDate: "2026-09-27",
                isWeek: true,
                sellerName: "Orlando Vendedor",
                companyName: "Empresa Teste",
                companyLogoUrl: null,
                submittedAt: null,
                stops: WEEK_STOPS,
              },
            },
          }
        : {
            visitResponseForm: {
              status: true,
              code: 200,
              message: "ok",
              data: {
                date: "2026-09-21",
                endDate: null,
                isWeek: false,
                sellerName: "Orlando Vendedor",
                companyName: "Empresa Teste",
                companyLogoUrl: null,
                submittedAt: null,
                stops: [
                  {
                    id: "stop-1",
                    date: "2026-09-21",
                    plannedOrder: 1,
                    contactType: "IN_PERSON",
                    clientName: "Depósito Central",
                    clientAlias: "DEPOSITO CENTRAL LTDA",
                    clientCity: "Feira de Santana",
                    clientState: "BA",
                    factoryNames: ["Fábrica Alfa", "Fábrica Beta"],
                    status: "PENDING",
                    outcome: null,
                    notes: null,
                    hasLinkedOrder: false,
                  },
                  {
                    id: "stop-2",
                    date: "2026-09-21",
                    plannedOrder: 2,
                    contactType: "REMOTE",
                    clientName: "Casa do Construtor",
                    clientAlias: null,
                    clientCity: "Salvador",
                    clientState: "BA",
                    factoryNames: ["Fábrica Alfa"],
                    // Já respondida e com pedido amarrado: a tela tem de abrir
                    // com o que está gravado, senão o vendedor acha que se perdeu.
                    status: "COMPLETED",
                    outcome: "SOLD",
                    notes: "cliente pediu para voltar dia 5",
                    hasLinkedOrder: true,
                  },
                ],
              },
            },
          },
  SubmitVisitResponses: {
    submitVisitResponses: {
      status: true,
      code: 200,
      message: "1 visita registrada. 1 pedido vinculado.",
    },
  },
  CompanyBranding: {
    company_branding: {
      status: true,
      data: {
        id: "c-1",
        razaoSocial: "Empresa Teste LTDA",
        nomeFantasia: "Empresa Teste",
        logoUrl: null,
        avatarUrl: null,
      },
    },
  },
  userFlowLayout: {
    userFlowLayout: { status: true, code: 200, message: "ok", data: [] },
  },
  ClientStats: {
    clientStats: {
      totalClients: 0,
      activeClients: 0,
      atRiskClients: 0,
      noVisit30d: 0,
    },
  },
  sellersStats: {
    sellersStats: {
      totalCount: 0,
      activeCount: 0,
      activeFactoryAccessCount: 0,
      inactiveFactoryAccessCount: 0,
    },
  },
  // Detalhe da fábrica (factories/[id] é SSR). DataResponse: o executeServerQueries
  // extrai `.data`. Usado pelos testes de factories/[id]/* (Lote 3).
  // `factory-missing` é a fábrica que não carrega.
  CompanyFactoryDetail: (variables: Record<string, unknown>) => ({
    company_factory_detail: {
      status: variables.id !== "factory-missing",
      message: "ok",
      data: {
        id: "cf-1",
        commissionRate: 10,
        commissionCalcBasis: "Faturado",
        paymentTermDays: 5,
        territory: "Sudeste",
        contractStart: null,
        contractEnd: null,
        specialConditions: null,
        factory: {
          id: "factory-1",
          cnpj: "11222333000181",
          razaoSocial: "Fábrica Detalhe LTDA",
          nomeFantasia: "Fábrica Detalhe",
          addressCity: "São Paulo",
          addressState: "SP",
          deletedAt: null,
        },
      },
    },
  }),

  // Console da plataforma (grupo `(platform)`): todas as telas buscam no
  // SERVIDOR. Vazias de propósito — como as listas acima, quem manda no que a
  // tela mostra é o `page.route` de cada spec. O que estas entradas garantem é
  // que o console não fique fora do stub (o teardown falha a suíte se uma
  // query SSR chegar sem resposta).
  PlatformOverview: {
    platformOverview: dataResponse({
      totalCompanies: 0,
      activeCompanies: 0,
      suspendedCompanies: 0,
      trialCompanies: 0,
      newCompaniesInPeriod: 0,
      totalUsers: 0,
      activeUsersInPeriod: 0,
      neverLoggedUsers: 0,
      engagedCompanies: 0,
      totalSellers: 0,
      totalClients: 0,
      totalFactoryLinks: 0,
      totalOrders: 0,
      ordersInPeriod: 0,
      gmvInPeriod: "0",
    }),
  },
  PlatformAttention: { platformAttention: dataResponse([]) },
  PlatformOperation: {
    platformOperation: dataResponse({
      activeClients: 0,
      positivatedClients: 0,
      visitsPlanned: 0,
      visitsDone: 0,
      averageTicket: "0",
      activeSellers: 0,
      ordersPerSeller: 0,
    }),
  },
  PlatformTenantHealth: { platformTenantHealth: dataResponse([]) },
  PlatformFeatureAdoption: { platformFeatureAdoption: dataResponse([]) },
  PlatformGrowth: { platformGrowth: dataResponse([]) },
  PlatformRetention: {
    platformRetention: dataResponse({
      currentMonth: "2026-09",
      months: [],
      overall: 0,
      cohorts: [],
    }),
  },
  PlatformEngagement: {
    platformEngagement: dataResponse({
      dailyAverage: 0,
      weeklyActive: 0,
      monthlyActive: 0,
      activeCompanies: 0,
      stickiness: 0,
      peakUsers: 0,
    }),
  },
  PlatformActivitySummary: {
    platformActivitySummary: dataResponse({
      totalActions: 0,
      totalErrors: 0,
      byAction: [],
      byCompany: [],
    }),
  },
  PlatformOperationHealth: {
    platformOperationHealth: dataResponse({
      failing: 0,
      slow: 0,
      operations: [],
    }),
  },
  PlatformOperationTrend: {
    platformOperationTrend: dataResponse({
      newOperations: [],
      vanishedOperations: [],
      daily: [],
      regressions: [],
    }),
  },
  PlatformHealth: {
    platformHealth: dataResponse({
      databaseRevision: "abc123",
      codeRevision: "abc123",
      hasPendingMigration: false,
      expiredTrials: 0,
      jobs: [],
    }),
  },
  PlatformJobHistory: { platformJobHistory: dataResponse([]) },
  PlatformTenants: { platform_tenants: emptyConnection() },
  PlatformUsersList: { platform_users: emptyConnection() },
  PlatformActivityList: { platform_activity: emptyConnection() },
  PlatformAuditList: { platform_audit: emptyConnection() },
  PlatformStaff: { platformStaff: dataResponse([]) },

  // As FICHAS do console (empresa e pessoa) buscam no servidor, como as listas.
  // A diferença é que estas duas dão `notFound()` quando a query volta com
  // `data: null`: uma ficha vazia seria mentira, então a página é 404 de
  // verdade. Por isso o stub responde com um registro — sem ele, todo spec da
  // ficha abriria na tela de 404. Os valores que a tela mostra continuam vindo
  // do `page.route` de cada spec.
  PlatformTenant: {
    platformTenant: dataResponse({
      id: "tenant-1",
      cnpj: "11222333000181",
      razaoSocial: "Empresa Console LTDA",
      nomeFantasia: "Empresa Console",
      segment: "Metais",
      plan: "corporate",
      logoUrl: null,
      isActive: true,
      suspendedAt: null,
      suspensionReason: null,
      trialEndsAt: null,
      maxUsers: null,
      maxSellers: null,
      createdAt: "2026-01-10T00:00:00Z",
      usersCount: 0,
      sellersCount: 0,
      clientsCount: 0,
      factoriesCount: 0,
      ordersCount: 0,
      ordersInPeriod: 0,
      gmvInPeriod: "0",
      lastLoginAt: null,
      lastOrderDate: null,
    }),
  },
  PlatformTenantUsers: { tenant_users: emptyConnection() },
  PlatformTenantAudit: { tenant_audit: emptyConnection() },
  PlatformTenantActivity: { tenant_activity: emptyConnection() },
  PlatformTenantActivitySummary: {
    platformActivitySummary: dataResponse({
      totalActions: 0,
      totalErrors: 0,
      byOperation: [],
      byDay: [],
    }),
  },
  PlatformUser: {
    platformUser: dataResponse({
      id: "puser-1",
      name: "Pessoa Console",
      email: "pessoa@console.test",
      role: "OWNER",
      isActive: true,
      lastLoginAt: null,
      createdAt: "2026-01-10T00:00:00Z",
      companyId: "tenant-1",
      companyName: "Empresa Console",
    }),
  },
  PlatformUserActivity: { user_activity: emptyConnection() },
};

// Operações SSR que chegaram sem resposta canned durante a suíte. O stub segue
// respondendo `{}` (não quebra o render), mas o globalSetup teardown FALHA a run
// inteira se este conjunto não estiver vazio — assim uma query SSR nova sem
// stub vira erro de CI em vez de passar silenciosamente. Módulo-nível: o mesmo
// processo do Playwright roda o stub, o setup e o teardown, então persiste.
const unhandledSsrOps = new Set<string>();

/** Operações SSR vistas sem resposta canned (para o teardown falhar a suíte). */
export function getUnhandledSsrOps(): string[] {
  return [...unhandledSsrOps];
}

let server: Server | undefined;

export function startStubBackend(port: number): Promise<void> {
  return new Promise((resolve) => {
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        let operationName = "";
        let variables: Record<string, unknown> = {};
        try {
          const parsed = JSON.parse(body || "{}");
          operationName = parsed.operationName ?? "";
          variables = parsed.variables ?? {};
        } catch {
          // corpo não-JSON: responde data vazio
        }
        // Uma operação SSR nova sem resposta canned cairia no `{}` e renderizaria
        // a página com dados vazios — passando o teste por acidente e mascarando
        // a quebra. Responder um erro aqui não basta: a página SSR degrada com
        // gracia (o `unstable_cache` engole o erro e o teste ainda passa). Então
        // REGISTRAMOS a operação e o teardown do globalSetup FALHA a run inteira
        // se algo ficou sem stub — vira erro de CI, não silêncio. Seguimos
        // respondendo `{}` para não quebrar o render no meio. (Operações sem nome
        // — introspecção etc. — são ignoradas.)
        if (operationName && !(operationName in SSR_RESPONSES)) {
          unhandledSsrOps.add(operationName);
          console.error(
            `[stub-backend] SSR sem resposta para "${operationName}". ` +
              `Adicione-a em SSR_RESPONSES (e2e/support/stub-backend.ts) — a página faz esse fetch no servidor.`
          );
        }
        const canned = SSR_RESPONSES[operationName] ?? {};
        // Os CABEÇALHOS vão junto das variáveis: as páginas por link (portal do
        // cliente, folha de resposta) não mandam o token nas variáveis — ele
        // viaja em `X-Portal-Token`/`X-Visit-Token`. Sem isto não há como um
        // stub distinguir link válido de link morto, e a tela de "link
        // inválido" ficaria sem teste justamente por ser a única defesa de uma
        // página que abre sem sessão.
        const data =
          typeof canned === "function"
            ? (
                canned as (
                  v: Record<string, unknown>,
                  h: Record<string, string | string[] | undefined>
                ) => unknown
              )(variables, req.headers)
            : canned;
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ data }));
      });
    });

    server.listen(port, () => {
      // unref: não impede o processo do Playwright de encerrar ao fim da suíte.
      server?.unref();
      resolve();
    });
  });
}
