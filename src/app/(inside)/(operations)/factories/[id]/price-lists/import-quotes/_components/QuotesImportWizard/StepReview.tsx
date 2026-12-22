import { Alert } from "@/components/Alert";
import { Card } from "@/components/Card";
import { Stepper } from "@/components/Stepper";
import { Title } from "@/components/Title";
import { plural, pluralWord } from "@/utils/format/plural";
import { AlertTriangle, Info } from "lucide-react";

import { PriceUnitChoice } from "../../../_components/PriceUnitChoice";
import { ConflictList } from "./ConflictList";
import { MergedQuotes, MergedRow } from "./interface";

interface Props {
  merged: MergedQuotes;
  unreadable: string[];
  missingFromCatalog: number;
  /** Produto vendido em embalagem; null = a pergunta do preço não se aplica. */
  packExample: MergedRow | null;
  pricesPerUnit: boolean | null;
  onPricesPerUnit: (value: boolean) => void;
  onChoose: (key: string, price: number) => void;
}

export function StepReview({
  merged,
  unreadable,
  missingFromCatalog,
  packExample,
  pricesPerUnit,
  onPricesPerUnit,
  onChoose,
}: Props) {
  const { rows, tiers, conflicts, skipped } = merged;
  const newCount = rows.filter((row) => row.isNew).length;
  const leftOut = skipped.length + unreadable.length;

  return (
    <div className="flex flex-col gap-20">
      <Stepper.Intro step={2} total={4} title="Confira os preços">
        Juntamos os orçamentos: são {plural(rows.length, "produto", "produtos")}{" "}
        no total
        {newCount > 0
          ? `, ${plural(newCount, "novo", "novos")} no cadastro da fábrica`
          : ""}
        .
      </Stepper.Intro>

      <Card.Root inset tone="transparent">
        <Card.Body padding="compact" className="flex flex-col gap-12">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className="flex flex-wrap items-baseline justify-between gap-8"
            >
              <Title variant="body-sm" weight="semibold">
                {tier.name}
              </Title>
              <Title
                variant="body-sm"
                color={tier.missing > 0 ? "warning" : "muted"}
              >
                {plural(tier.count, "produto", "produtos")}
                {tier.missing > 0
                  ? ` (${pluralWord(tier.missing, "falta", "faltam")} ${tier.missing})`
                  : ""}
              </Title>
            </div>
          ))}
        </Card.Body>
      </Card.Root>

      {missingFromCatalog > 0 && (
        <Alert.Root variant="info">
          <Alert.Icon icon={Info} />
          <Alert.Content>
            <Alert.Description>
              {plural(
                missingFromCatalog,
                "produto cadastrado não está",
                "produtos cadastrados não estão"
              )}{" "}
              nos orçamentos. Se faltou algum arquivo, volte e envie. Você
              também pode completar a tabela outro dia.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      {conflicts.length > 0 && (
        <ConflictList conflicts={conflicts} onChoose={onChoose} />
      )}

      {leftOut > 0 && (
        <Alert.Root variant="warning">
          <Alert.Icon icon={AlertTriangle} />
          <Alert.Content>
            <Alert.Title>
              {plural(leftOut, "item vai", "itens vão")} ficar de fora
            </Alert.Title>
            <Alert.Description>
              Faltou código, nome ou preço no orçamento. A lista completa
              aparece no fim da importação.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      {packExample && (
        <PriceUnitChoice
          example={packExample}
          pricesPerUnit={pricesPerUnit}
          onChange={onPricesPerUnit}
        />
      )}
    </div>
  );
}
