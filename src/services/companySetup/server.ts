import { gqlFetch } from "@/services/graphql/gqlFetch";
import { getServerCookie } from "@/utils/cookies/serverCookie";
import { cache } from "react";

import { COMPANY_SETUP_PENDING_QUERY } from "./gql";

interface CompanySetupPendingQueryData {
  companySetupPending: boolean;
}

/**
 * A empresa ainda está na configuração inicial? Lido no servidor para a casca
 * já nascer com o item "Configuração inicial" no menu — buscar no cliente faria
 * o item aparecer meio segundo depois, empurrando o menu inteiro para baixo.
 *
 * Sem `unstable_cache`, de propósito: ao concluir a configuração o item tem de
 * sumir no `router.refresh()` seguinte, e um cache entre requests o deixaria
 * no menu por mais um tempo. A consulta é uma leitura de coluna.
 *
 * Qualquer falha responde `false`: o pior caso é o menu sem o atalho (a tela
 * segue acessível em Configurações), nunca a casca quebrada.
 */
export const getCompanySetupPending = cache(async (): Promise<boolean> => {
  try {
    const token = await getServerCookie<string>("token");
    if (!token) return false;
    const response = await gqlFetch<CompanySetupPendingQueryData>(
      { query: COMPANY_SETUP_PENDING_QUERY },
      token
    );
    return response.data?.companySetupPending === true;
  } catch {
    return false;
  }
});
