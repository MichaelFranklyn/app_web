"use client";

import { useFeature } from "@/services/plan";
import { useRouter } from "next/navigation";
import { ComponentProps, useState } from "react";

import { AddPriceListModal } from "./AddPriceListModal";
import { ClonePriceListModal } from "./ClonePriceListModal";

type Controlled = "open" | "onOpenChange";

interface Props {
  addProps: Omit<
    ComponentProps<typeof AddPriceListModal>,
    "onChooseImport" | "onChooseQuotes" | "onChooseClone"
  >;
  cloneProps: Omit<ComponentProps<typeof ClonePriceListModal>, Controlled>;
  /** Só com 2+ tabelas: com uma só, "Clonar" não tem "outra" a escolher. */
  canClone: boolean;
}

/**
 * Um botão só, "Nova tabela", e a pergunta dentro dele: importar a planilha,
 * juntar orçamentos, criar sem importação ou clonar outra tabela (mesmo desenho do "Importar
 * pedido"). Antes importar e clonar moravam num menu "Mais ações" ao lado.
 *
 * Importar e juntar orçamentos levam a páginas próprias. O clone é outro modal: o de "Nova tabela"
 * fecha e ele abre — nunca um sobre o outro.
 */
export function NewPriceListActions({ addProps, cloneProps, canClone }: Props) {
  const router = useRouter();
  const [cloneOpen, setCloneOpen] = useState(false);
  // Importação em massa é recurso de plano: sem ele, o cartão some.
  const canImport = useFeature("BULK_IMPORT");

  return (
    <>
      <AddPriceListModal
        {...addProps}
        onChooseImport={
          canImport
            ? () =>
                router.push(
                  `/factories/${addProps.companyFactoryId}/price-lists/import`
                )
            : undefined
        }
        onChooseQuotes={
          canImport
            ? () =>
                router.push(
                  `/factories/${addProps.companyFactoryId}/price-lists/import-quotes`
                )
            : undefined
        }
        onChooseClone={canClone ? () => setCloneOpen(true) : undefined}
      />
      {canClone && (
        <ClonePriceListModal
          {...cloneProps}
          open={cloneOpen}
          onOpenChange={setCloneOpen}
        />
      )}
    </>
  );
}
