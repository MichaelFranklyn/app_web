"use client";

import { UserData } from "@/app/(auth)/login/interface";
import { usePlan } from "@/services/plan";
import { isOwnerRole } from "@/utils/auth/roles";
import { setCookie } from "@/utils/cookies/clientCookie";
import { getTodayIso } from "@/utils/format/date";
import { rememberListUrl } from "@/utils/listReturnUrl";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ROLE_LABEL, SIDEBAR_COLLAPSED_COOKIE, visibleNav } from "./navConfig";

interface UseInsideLayoutParams {
  /** Quem está logado, lido do cookie NO SERVIDOR (ver `layout.tsx`). */
  userData: UserData | null;
  /** Preferência de sidebar recolhida, também vinda do servidor. */
  initialCollapsed: boolean;
  /** Empresa ainda na configuração inicial — também resolvido no servidor,
   *  para o atalho já nascer no menu (sem empurrar os itens depois). */
  setupPending: boolean;
}

const getUserInitials = (name: string): string =>
  name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

/**
 * Cérebro do InsideLayout: agrupa os 4 concerns que antes viviam soltos no
 * `layout.tsx` — dados/derivados do usuário, rótulo da página, estado do drawer
 * (mobile) e do collapse da sidebar (desktop, persistido). O `layout.tsx` fica
 * só com o render.
 *
 * Quem está logado e se a sidebar está recolhida chegam PRONTOS do servidor, e
 * não de um efeito pós-mount. Era daí que vinha o tranco visível em toda tela
 * de dentro: o primeiro render saía sem papel (menu curto) e com a sidebar
 * larga (232px), e um instante depois o efeito trocava as duas coisas — o menu
 * ganhava itens e o conteúdo escorregava 160px para a esquerda. O Speed
 * Insights conta isso como CLS em cada visita, em todas as rotas de dentro.
 */
export function useInsideLayout({
  userData,
  initialCollapsed,
  setupPending,
}: UseInsideLayoutParams) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // A Agenda na visão de dia ("Rota do dia"), distinta da semana e do mês.
  const isDayRoute =
    pathname === "/schedule" && searchParams.get("view") === "day";

  // Data de hoje resolvida só no cliente (evita mismatch de hidratação).
  const [todayIso, setTodayIso] = useState<string | null>(null);
  // Drawer do menu lateral no mobile/tablet (no desktop a sidebar é fixa).
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Sidebar recolhida (só ícones) — comportamento exclusivo do desktop. O valor
  // inicial é o do cookie, então servidor e cliente pintam a MESMA largura.
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);

  useEffect(() => {
    setTodayIso(getTodayIso());
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      // Cookie, e não localStorage: o servidor precisa ler a preferência para
      // renderizar a largura certa de primeira.
      setCookie(SIDEBAR_COLLAPSED_COOKIE, next);
      return next;
    });
  };

  // Fecha o menu ao trocar de página (relevante no mobile).
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Memoriza o recorte (filtros, página, ordenação) de cada tela, para o link
  // de volta do breadcrumb reabrir a lista como ela estava. Aqui na casca, e
  // não em cada hook de tabela: são vários os que escrevem na URL, e todos
  // passam pelo `useSearchParams`.
  const query = searchParams.toString();
  useEffect(() => {
    rememberListUrl(pathname, query);
  }, [pathname, query]);

  // Cada item tem o seu `access`, que espelha o guard da rota: o vendedor não
  // vê "Configurações" (as telas da área se recortam no menu interno dela). As rotas seguem protegidas server-side — aqui é só a UI do menu.
  // SU enxerga também os itens de plataforma.
  //
  // O plano corta antes do papel: o que a empresa não contratou não aparece
  // para ninguém. Vem do SSR (ver o layout), então o menu já nasce certo — sem
  // itens que somem depois que a resposta chega.
  const { features } = usePlan();
  const navItems = visibleNav(userData?.role, features, setupPending);
  const userInitials = userData ? getUserInitials(userData.userName) : "—";
  const userName = userData?.userName ?? "Usuário";
  const userRole = userData?.role
    ? (ROLE_LABEL[userData.role] ?? userData.role)
    : "—";
  // Dono da conta: ganha o atalho "Dados da empresa" no menu do usuário.
  const canManageCompany = isOwnerRole(userData?.role);

  return {
    pathname,
    isDayRoute,
    todayIso,
    drawerOpen,
    setDrawerOpen,
    isCollapsed,
    toggleCollapsed,
    navItems,
    userName,
    userRole,
    userInitials,
    canManageCompany,
  };
}
