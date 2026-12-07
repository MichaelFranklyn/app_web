"use client";

import { useFeature } from "@/services/plan";
import { useSearchParams } from "next/navigation";
import { ComponentProps, useState } from "react";

import { AddPriceListModal } from "./AddPriceListModal";
import { ClonePriceListModal } from "./ClonePriceListModal";
import { ImportPriceListModal } from "./ImportPriceListModal";

type Controlled = "open" | "onOpenChange";

interface Props {
  addProps: Omit<
    ComponentProps<typeof AddPriceListModal>,
    "onChooseImport" | "onChooseClone"
  >;
  importProps: Omit<ComponentProps<typeof ImportPriceListModal>, Controlled>;
  cloneProps: Omit<ComponentProps<typeof ClonePriceListModal>, Controlled>;
  /** Só com 2+ tabelas: com uma só, "Clonar" não tem "outra" a escolher. */
  canClone: boolean;
}

/**
 * Um botão só, "Nova tabela", e a pergunta dentro dele: importar a planilha,
 * criar sem importação ou clonar outra tabela (mesmo desenho do "Importar
 * pedido"). Antes importar e clonar moravam num menu "Mais ações" ao lado.
 *
 * A importação e o clone são modais próprios: o de "Nova tabela" fecha e o
 * escolhido abre — nunca um sobre o outro.
 */
export function NewPriceListActions({
  addProps,
  importProps,
  cloneProps,
  canClone,
}: Props) {
  const searchParams = useSearchParams();
  // Aberto direto pelo CTA do modal de importar produtos e pela aba Modelos
  // (?import=price-list).
  const [importOpen, setImportOpen] = useState(
    searchParams.get("import") === "price-list"
  );
  const [cloneOpen, setCloneOpen] = useState(false);
  // Importação em massa é recurso de plano: sem ele, o cartão some.
  const canImport = useFeature("BULK_IMPORT");

  return (
    <>
      <AddPriceListModal
        {...addProps}
        onChooseImport={canImport ? () => setImportOpen(true) : undefined}
        onChooseClone={canClone ? () => setCloneOpen(true) : undefined}
      />
      {canImport && (
        <ImportPriceListModal
          {...importProps}
          open={importOpen}
          onOpenChange={setImportOpen}
        />
      )}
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
