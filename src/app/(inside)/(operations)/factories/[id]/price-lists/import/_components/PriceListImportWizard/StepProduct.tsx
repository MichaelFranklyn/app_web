import { Card } from "@/components/Card";
import { FieldMapper, Reconciliation } from "@/components/Import";
import { Stepper } from "@/components/Stepper";
import { Title } from "@/components/Title";
import { ColumnChoice } from "@/utils/import/columns";
import { ComponentProps, Dispatch, SetStateAction } from "react";

import { PRICE_REQUIRED_FIELDS } from "./build";
import {
  MappingState,
  ProductFieldKey,
  TARGET_FIELDS,
} from "../../../../_shared/productImportMapping";

const NOT_IN_SHEET = "Não tem na planilha";

/** Nestes campos a pessoa pode pular: nome e ajuda mais diretos que os do cadastro. */
const OTHER_FIELD_TEXT: Partial<
  Record<ProductFieldKey, { label: string; help: string }>
> = {
  unit: {
    label: "Unidade",
    help: "Como o produto é contado: peça, quilo, litro, metro…",
  },
  unitLabel: {
    label: "Tipo de embalagem",
    help: "Como o produto vem fechado: caixa, saco, fardo, pacote…",
  },
};

type ReconState = ComponentProps<typeof Reconciliation>["recon"];
type ReconChange = ComponentProps<typeof Reconciliation>["onChange"];

interface StepProductProps {
  headers: string[];
  rows: string[][];
  mapping: MappingState;
  setMapping: Dispatch<SetStateAction<MappingState>>;
  ncmChoice: ColumnChoice;
  setNcmChoice: (choice: ColumnChoice) => void;
  distinctUnits: string[];
  distinctPacks: string[];
  unitLabels: string[];
  packLabels: string[];
  unitRecon: ReconState;
  setUnitFinal: ReconChange;
  packRecon: ReconState;
  setPackFinal: ReconChange;
}

export function StepProduct({
  headers,
  rows,
  mapping,
  setMapping,
  ncmChoice,
  setNcmChoice,
  distinctUnits,
  distinctPacks,
  unitLabels,
  packLabels,
  unitRecon,
  setUnitFinal,
  packRecon,
  setPackFinal,
}: StepProductProps) {
  return (
    <div className="flex flex-col gap-12">
      <Stepper.Intro
        step={3}
        total={7}
        title="Confira onde estão os dados do produto"
      >
        Já escolhemos as colunas para você. Veja se os exemplos embaixo de cada
        campo estão certos. Se algum estiver errado, escolha outra coluna.
      </Stepper.Intro>
      <Title variant="body-sm" weight="medium">
        Dados principais
      </Title>
      {TARGET_FIELDS.filter((field) =>
        PRICE_REQUIRED_FIELDS.includes(String(field.key))
      ).map((field) => (
        <FieldMapper
          key={field.key}
          label={field.label}
          help={field.description}
          fixedExample={field.fixedExample}
          headers={headers}
          rows={rows}
          required
          choice={mapping[field.key] ?? { kind: "none" }}
          onChange={(choice) =>
            setMapping((p) => ({ ...p, [field.key]: choice }))
          }
        />
      ))}

      <div className="flex flex-col gap-4 pt-4">
        <Title variant="body-sm" weight="medium">
          Outros dados
        </Title>
        <Title variant="body-sm" color="muted">
          Se não souber, pode pular. Estes dados não mudam o preço.
        </Title>
      </div>
      {TARGET_FIELDS.filter(
        (field) => !PRICE_REQUIRED_FIELDS.includes(String(field.key))
      ).map((field) => (
        <FieldMapper
          key={field.key}
          label={OTHER_FIELD_TEXT[field.key]?.label ?? field.label}
          help={OTHER_FIELD_TEXT[field.key]?.help ?? field.description}
          fixedExample={field.fixedExample}
          noneLabel={NOT_IN_SHEET}
          headers={headers}
          rows={rows}
          choice={mapping[field.key] ?? { kind: "none" }}
          onChange={(choice) =>
            setMapping((p) => ({ ...p, [field.key]: choice }))
          }
        />
      ))}
      <FieldMapper
        label="NCM"
        help="Código de 8 números usado na nota fiscal (ex.: 3926.90.90). Não muda o preço."
        headers={headers}
        rows={rows}
        noneLabel={NOT_IN_SHEET}
        choice={ncmChoice}
        onChange={setNcmChoice}
      />
      {(distinctUnits.length > 0 || distinctPacks.length > 0) && (
        <Card.Root inset>
          <Card.Body padding="sm">
            <Reconciliation
              title="Unidades"
              values={distinctUnits}
              existingLabels={unitLabels}
              recon={unitRecon}
              onChange={setUnitFinal}
            />
            <Reconciliation
              title="Tipos de embalagem"
              values={distinctPacks}
              existingLabels={packLabels}
              recon={packRecon}
              onChange={setPackFinal}
            />
          </Card.Body>
        </Card.Root>
      )}
    </div>
  );
}
