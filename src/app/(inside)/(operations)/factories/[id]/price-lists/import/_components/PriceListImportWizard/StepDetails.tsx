import { Emphasis } from "@/components/Emphasis";
import { Alert } from "@/components/Alert";
import { Input } from "@/components/Input";
import { Stepper } from "@/components/Stepper";
import { plural, pluralWord } from "@/utils/format/plural";
import { Info } from "lucide-react";
import { ChangeEvent } from "react";

import { GroupTargetFields } from "./GroupTargetFields";
import { ImportReview } from "./ImportReview";
import { ActivePriceList } from "../../../_shared/interface";
import { ImportMode, TierColumn } from "./interface";
import { ImportPreviewRow } from "./preview";

interface StepDetailsProps {
  activeLists: ActivePriceList[];
  mode: ImportMode;
  /** A pergunta mora no primeiro passo; o bundle guarda o setter para os testes. */
  setMode: (mode: ImportMode) => void;
  targetListId: string | null;
  setTargetListId: (id: string | null) => void;
  tierColumns: TierColumn[];
  setTierColumns: (columns: TierColumn[]) => void;
  listName: string;
  setListName: (value: string) => void;
  region: string;
  setRegion: (value: string) => void;
  validFrom: Date | null;
  setValidFrom: (value: Date | null) => void;
  validUntil: Date | null;
  setValidUntil: (value: Date | null) => void;
  isLoading: boolean;
  skippedRows: number;
  importableRows: number;
  defaultedCount: number;
  previewRows: ImportPreviewRow[];
  pricesPerUnit: boolean;
  replacedList: ActivePriceList | null;
}

export function StepDetails({
  activeLists,
  mode,
  targetListId,
  setTargetListId,
  tierColumns,
  setTierColumns,
  listName,
  setListName,
  region,
  setRegion,
  validFrom,
  setValidFrom,
  validUntil,
  setValidUntil,
  isLoading,
  skippedRows,
  importableRows,
  defaultedCount,
  previewRows,
  pricesPerUnit,
  replacedList,
}: StepDetailsProps) {
  return (
    <div className="flex flex-col gap-12">
      {mode === "group" ? (
        <Stepper.Intro
          step={6}
          total={7}
          title="Para terminar, confira o grupo"
        >
          Se estiver tudo certo, clique em <Emphasis>Importar tabela</Emphasis>.
        </Stepper.Intro>
      ) : (
        <Stepper.Intro
          step={6}
          total={7}
          title="Para terminar, dê um nome à tabela"
        >
          Pode ser o mesmo nome que está na planilha. Depois clique em{" "}
          <Emphasis>Importar tabela</Emphasis>.
        </Stepper.Intro>
      )}
      {mode === "group" ? (
        <GroupTargetFields
          activeLists={activeLists}
          targetListId={targetListId}
          setTargetListId={setTargetListId}
          tierColumns={tierColumns}
          setTierColumns={setTierColumns}
          disabled={isLoading}
        />
      ) : (
        <>
          <Input.Text
            label="Nome da tabela"
            required
            value={listName}
            placeholder="Ex: LISTA 39 - NORDESTE"
            disabled={isLoading}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              setListName(e.target.value)
            }
          />
          {/* Região é FISCAL (ICMS do estado): grupo de clientes é nível. */}
          <Input.Text
            label="Estado ou região"
            value={region}
            placeholder="Em branco, vale para todos"
            disabled={isLoading}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              setRegion(e.target.value)
            }
          />
          <div className="grid grid-cols-2 gap-8">
            <Input.Date
              label="Vale a partir de"
              required
              value={validFrom}
              disabled={isLoading}
              onChange={(d: unknown) =>
                setValidFrom(d instanceof Date ? d : null)
              }
            />
            <Input.Date
              label="Vale até"
              value={validUntil}
              disabled={isLoading}
              onChange={(d: unknown) =>
                setValidUntil(d instanceof Date ? d : null)
              }
            />
          </div>
        </>
      )}
      <ImportReview
        mode={mode}
        importableRows={importableRows}
        tierColumns={tierColumns}
        replacedList={replacedList}
        previewRows={previewRows}
        pricesPerUnit={pricesPerUnit}
      />
      {skippedRows > 0 && (
        <Alert.Root variant="warning">
          <Alert.Icon icon={Info} />
          <Alert.Content>
            <Alert.Description>
              {plural(
                skippedRows,
                "linha da planilha fica de fora",
                "linhas da planilha ficam de fora"
              )}{" "}
              porque não têm código ou nome de produto (títulos e totais, por
              exemplo).{" "}
              {pluralWord(importableRows, "Será importada", "Serão importadas")}{" "}
              {plural(importableRows, "linha", "linhas")}.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      {defaultedCount > 0 && (
        <Alert.Root variant="warning">
          <Alert.Icon icon={Info} />
          <Alert.Content>
            <Alert.Description>
              {plural(
                defaultedCount,
                "produto está sem a quantidade por embalagem na planilha e entra",
                "produtos estão sem a quantidade por embalagem na planilha e entram"
              )}{" "}
              com 1 unidade. Você pode corrigir depois em cada produto.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
    </div>
  );
}
