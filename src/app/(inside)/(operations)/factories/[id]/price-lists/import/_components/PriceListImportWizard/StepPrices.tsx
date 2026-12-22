import { Stepper } from "@/components/Stepper";

import { ImportMode, TierColumn } from "./interface";
import { ImportPreviewRow } from "./preview";
import { PricePreview } from "./PricePreview";
import { PriceUnitChoice } from "../../../_components/PriceUnitChoice";
import { TierMapper } from "./TierMapper";

interface StepPricesProps {
  headers: string[];
  rows: string[][];
  mode: ImportMode;
  tierColumns: TierColumn[];
  setTierColumns: (tiers: TierColumn[]) => void;
  pricesPerUnit: boolean;
  setPricesPerUnit: (value: boolean) => void;
  previewRows: ImportPreviewRow[];
}

export function StepPrices({
  headers,
  rows,
  mode,
  tierColumns,
  setTierColumns,
  pricesPerUnit,
  setPricesPerUnit,
  previewRows,
}: StepPricesProps) {
  // Sem produto em embalagem com mais de uma unidade, as duas respostas dão o
  // mesmo preço: a pergunta nem aparece.
  const packExample = previewRows.find((row) => row.unitPerPack > 1);

  return (
    <div className="flex flex-col gap-24">
      {mode === "group" ? (
        <Stepper.Intro
          step={4}
          total={7}
          title="Onde está o preço deste grupo?"
        >
          Escolha a coluna do preço e dê um nome ao grupo de clientes.
        </Stepper.Intro>
      ) : (
        <Stepper.Intro step={4} total={7} title="Onde estão os preços?">
          Escolha a coluna do preço e dê um nome a ele. Se a fábrica tem mais de
          um preço (ex.: Ouro e Prata), adicione um para cada.
        </Stepper.Intro>
      )}
      <TierMapper
        headers={headers}
        rows={rows}
        mode={mode}
        tiers={tierColumns}
        onChange={setTierColumns}
      />
      {packExample && (
        <PriceUnitChoice
          example={packExample}
          pricesPerUnit={pricesPerUnit}
          onChange={setPricesPerUnit}
        />
      )}
      <PricePreview
        rows={previewRows}
        pricesPerUnit={pricesPerUnit}
        title="Vai ficar assim no sistema. Os preços estão certos?"
      />
    </div>
  );
}
