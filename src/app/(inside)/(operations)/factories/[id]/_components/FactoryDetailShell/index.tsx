"use client";

import { PageContent } from "@/components/PageContent";
import { useOptimisticObject } from "@/hooks/useOptimisticObject";
import { ReactNode, useState } from "react";
import { FactoryDetailProvider } from "../../context";
import { CompanyFactoryDetail } from "../../interface";
import { ApplyCommissionRateModal } from "../ApplyCommissionRateModal";
import { FactorySectionHeader } from "../FactorySectionHeader";

interface Props {
  companyFactory: CompanyFactoryDetail;
  onRefetch: () => void;
  children: ReactNode;
}

/**
 * Casca client do detalhe da fábrica: mantém o estado otimista do
 * company_factory (server data) e o expõe via contexto para o cabeçalho e as seções.
 * Reconciliação via `onRefetch` (server action de revalidate).
 */
export function FactoryDetailShell({
  companyFactory,
  onRefetch,
  children,
}: Props) {
  const optimistic = useOptimisticObject<CompanyFactoryDetail>({
    initialData: companyFactory,
  });
  const [applyRatePrompt, setApplyRatePrompt] = useState(false);

  return (
    <FactoryDetailProvider
      value={{
        companyFactory: optimistic.data,
        applyRatePrompt,
        setApplyRatePrompt,
        updateOptimistic: optimistic.updateOptimistic,
        commit: optimistic.commit,
        rollback: optimistic.rollback,
        refetch: onRefetch,
      }}
    >
      <PageContent>
        <FactorySectionHeader />
        {children}
      </PageContent>

      {/* Montado uma vez, na casca: é aberto de duas portas (o botão ao lado
          da comissão e o salvamento de uma taxa diferente). Sem gatilho
          próprio: quem abre é o contexto. */}
      <ApplyCommissionRateModal />
    </FactoryDetailProvider>
  );
}
