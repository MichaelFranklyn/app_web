import { Card } from "@/components/Card";
import { Emphasis } from "@/components/Emphasis";
import { Title } from "@/components/Title";
import { plural } from "@/utils/format/plural";

import { ActivePriceList } from "../../../_shared/interface";
import { ImportMode, TierColumn } from "./interface";
import { PricePreview } from "./PricePreview";
import { ImportPreviewRow } from "./preview";

interface Props {
  mode: ImportMode;
  importableRows: number;
  tierColumns: TierColumn[];
  replacedList: ActivePriceList | null;
  previewRows: ImportPreviewRow[];
  pricesPerUnit: boolean;
}

/**
 * O resumo antes do botão "Importar tabela": quantos produtos entram, com
 * quais níveis, o que acontece com a tabela que vale hoje e três produtos de
 * exemplo. É a última chance de perceber uma coluna trocada.
 */
export function ImportReview({
  mode,
  importableRows,
  tierColumns,
  replacedList,
  previewRows,
  pricesPerUnit,
}: Props) {
  const tierNames = tierColumns
    .filter((t) => t.columnIndex !== null && t.tierName.trim() !== "")
    .map((t) => t.tierName.trim());

  return (
    <div className="flex flex-col gap-8">
      <Title variant="body-sm" weight="medium">
        Resumo do que vai ser importado
      </Title>
      <Card.Root inset>
        <Card.Body padding="sm">
          <Title variant="caption">
            <Emphasis>{plural(importableRows, "produto", "produtos")}</Emphasis>{" "}
            {importableRows === 1 ? "será importado" : "serão importados"}
            {mode === "replace" && tierNames.length > 1 && (
              <>
                , com os preços <Emphasis>{tierNames.join(", ")}</Emphasis>
              </>
            )}
            .
          </Title>
          {mode === "replace" && (
            <Title variant="caption" color="muted">
              {replacedList ? (
                <>
                  Esta tabela entra no lugar da{" "}
                  <Emphasis>{replacedList.name}</Emphasis>, que fica guardada no
                  histórico.
                </>
              ) : (
                "Esta passa a ser a tabela que vale."
              )}{" "}
              Produtos novos são cadastrados sozinhos.
            </Title>
          )}
          <Title variant="caption" color="muted">
            Pode levar alguns minutos. Avisamos quando terminar.
          </Title>
        </Card.Body>
      </Card.Root>
      <PricePreview
        rows={previewRows}
        pricesPerUnit={pricesPerUnit}
        title="Produtos de exemplo"
      />
    </div>
  );
}
