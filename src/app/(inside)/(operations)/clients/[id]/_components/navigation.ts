import {
  Boxes,
  CalendarCheck,
  ClipboardList,
  Factory,
  Gauge,
  Headset,
  LayoutDashboard,
  LucideIcon,
  Package,
} from "lucide-react";

export interface ClientSection {
  /** Segmento da rota, em `/clients/[id]/<segment>`. */
  segment: string;
  label: string;
  icon: LucideIcon;
}

export interface ClientSectionGroup {
  /** Sem nome: a seção abre o menu sozinha. */
  label?: string;
  /** Recurso do plano que o grupo inteiro exige. */
  feature?: "ROUTINES";
  sections: ClientSection[];
}

/** O menu do cliente: fonte única do menu interno e da trilha. */
export const CLIENT_SECTION_GROUPS: ClientSectionGroup[] = [
  {
    sections: [
      { segment: "overview", label: "Visão geral", icon: LayoutDashboard },
    ],
  },
  {
    label: "Vendas",
    sections: [
      { segment: "factories", label: "Fábricas", icon: Factory },
      { segment: "orders", label: "Pedidos", icon: ClipboardList },
      // Sem `feature` de propósito: a leitura sai dos PEDIDOS, não do motor de
      // rotina — quem só vende e fatura precisa dela igual.
      { segment: "products", label: "Produtos", icon: Package },
    ],
  },
  {
    // Tratativas de problema (mercadoria, pagamento, entrega) — também sem
    // `feature`: reclamação de cliente é operação básica.
    label: "Atendimento",
    sections: [{ segment: "support", label: "Reclamações", icon: Headset }],
  },
  {
    // Visita, estoque estimado e score são o motor de rotina: um recurso só, e
    // um plano que não o tem não tem nenhum dos três.
    label: "Rotina",
    feature: "ROUTINES",
    sections: [
      // "Visitas", e não "Agenda": é o histórico e as próximas visitas DESTE
      // cliente; "Agenda" é a semana do vendedor (crítica de 23/11/2026).
      { segment: "visits", label: "Visitas", icon: CalendarCheck },
      { segment: "stock", label: "Estoque estimado", icon: Boxes },
      { segment: "score", label: "Score", icon: Gauge },
    ],
  },
];

/** A seção aberta, pelo endereço. */
export const getActiveSection = (
  pathname: string,
  basePath: string
): ClientSection | undefined =>
  CLIENT_SECTION_GROUPS.flatMap((group) => group.sections).find(
    ({ segment }) =>
      pathname === `${basePath}/${segment}` ||
      pathname.startsWith(`${basePath}/${segment}/`)
  );
