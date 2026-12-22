import { EmptyState } from "@/components/EmptyState";
import { FeatureGate } from "@/components/FeatureGate";
import { Lock } from "lucide-react";
import { ReactNode } from "react";

/** Importar arquivo de preços depende do plano, seja planilha ou orçamento. */
export function ImportFeatureGate({ children }: { children: ReactNode }) {
  return (
    <FeatureGate
      feature="BULK_IMPORT"
      fallback={
        <EmptyState.Root>
          <EmptyState.Icon>
            <Lock />
          </EmptyState.Icon>
          <EmptyState.Title>
            Seu plano não inclui a importação de planilhas
          </EmptyState.Title>
          <EmptyState.Description>
            Você ainda pode criar a tabela e digitar os preços na página de
            preços da fábrica.
          </EmptyState.Description>
        </EmptyState.Root>
      }
    >
      {children}
    </FeatureGate>
  );
}
