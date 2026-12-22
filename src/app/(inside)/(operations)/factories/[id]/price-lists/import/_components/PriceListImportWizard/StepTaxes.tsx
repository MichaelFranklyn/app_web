import { Badge } from "@/components/Badges";
import { Card } from "@/components/Card";
import { HelpTooltip } from "@/components/HelpTooltip";
import { FieldMapper } from "@/components/Import";
import { Input } from "@/components/Input";
import { Stepper } from "@/components/Stepper";
import { Title } from "@/components/Title";
import { ColumnChoice } from "@/utils/import/columns";
import { plural } from "@/utils/format/plural";
import { useState } from "react";

import { hasConfiguredTaxes } from "./build";
import { TaxColumn } from "./interface";
import { formatRateSample } from "./preview";
import {
  EMPTY_ST_MVA,
  isStMvaComplete,
  isStMvaPartial,
  StMvaChoices,
  StMvaFields,
} from "./StMvaFields";
import { TaxMapper } from "./TaxMapper";

interface StepTaxesProps {
  headers: string[];
  rows: string[][];
  /** Fábrica cobra o IPI no pedido: a coluna é importada, mas fica fora do preço. */
  ipiInOrder: boolean;
  ipiChoice: ColumnChoice;
  onIpiChoice: (choice: ColumnChoice) => void;
  ipiAsFraction: boolean;
  setIpiAsFraction: (value: boolean) => void;
  taxColumns: TaxColumn[];
  setTaxColumns: (taxes: TaxColumn[]) => void;
  validTaxesCount: number;
  stMva: StMvaChoices;
  onStMvaChange: (next: StMvaChoices) => void;
  taxesAsFraction: boolean;
  setTaxesAsFraction: (value: boolean) => void;
}

const ST_HELP =
  "O sistema calcula o ST de cada produto com os números que você informar aqui. Produto com MVA zero fica sem ST.";

export function StepTaxes({
  headers,
  rows,
  ipiInOrder,
  ipiChoice,
  onIpiChoice,
  ipiAsFraction,
  setIpiAsFraction,
  taxColumns,
  setTaxColumns,
  validTaxesCount,
  stMva,
  onStMvaChange,
  taxesAsFraction,
  setTaxesAsFraction,
}: StepTaxesProps) {
  // Primeiro a pergunta "o que a planilha tem?"; só abre o bloco marcado. Parte
  // do que já está mapeado (palpite automático ou modelo da fábrica).
  const [has, setHas] = useState({
    ipi: ipiChoice.kind !== "none",
    simple: taxColumns.length > 0,
    st: isStMvaComplete(stMva) || isStMvaPartial(stMva),
  });

  // Desmarcar limpa o mapeamento: o que não aparece na tela não é importado.
  const toggleIpi = (on: boolean) => {
    setHas((h) => ({ ...h, ipi: on }));
    if (!on) onIpiChoice({ kind: "none" });
  };
  const toggleSimple = (on: boolean) => {
    setHas((h) => ({ ...h, simple: on }));
    if (!on) setTaxColumns([]);
  };
  const toggleSt = (on: boolean) => {
    setHas((h) => ({ ...h, st: on }));
    if (!on) onStMvaChange(EMPTY_ST_MVA);
  };

  return (
    <div className="flex flex-col gap-12">
      <Stepper.Intro step={5} total={7} title="A planilha tem impostos?">
        Não tem, ou não sabe? Deixe tudo desmarcado e clique em Próximo.
      </Stepper.Intro>

      <div className="flex flex-col gap-8">
        <Title variant="body-sm" weight="medium">
          Marque só os que aparecem na planilha
        </Title>
        <Input.Checkbox
          checked={has.ipi}
          onChange={(e) => toggleIpi(e.target.checked)}
          label="IPI"
        />
        <Input.Checkbox
          checked={has.simple}
          onChange={(e) => toggleSimple(e.target.checked)}
          label="ICMS, FECP ou outro imposto"
        />
        <Input.Checkbox
          checked={has.st}
          onChange={(e) => toggleSt(e.target.checked)}
          label="ST (substituição tributária)"
        />
      </div>

      {has.ipi && (
        <Card.Root inset>
          <Card.Header>
            <Card.Header.Title>IPI</Card.Header.Title>
            <Card.Header.Actions>
              <Badge.Root
                color={ipiChoice.kind !== "none" ? "green" : "amber"}
                appearance="tinted"
              >
                <Badge.Text>
                  {ipiChoice.kind !== "none" ? "Pronto" : "Escolha a coluna"}
                </Badge.Text>
              </Badge.Root>
            </Card.Header.Actions>
          </Card.Header>
          <Card.Body padding="compact">
            {ipiInOrder && (
              <Title variant="caption" color="secondary">
                Nesta fábrica o IPI entra só no pedido. Escolha a coluna mesmo
                assim: o sistema guarda o IPI de cada produto e soma na hora do
                pedido.
              </Title>
            )}
            <FieldMapper
              label="Coluna do IPI"
              help={
                ipiInOrder
                  ? "A porcentagem de IPI de cada produto. Não muda o preço da tabela."
                  : "A porcentagem de IPI de cada produto."
              }
              headers={headers}
              rows={rows}
              formatSample={(value) => formatRateSample(value, ipiAsFraction)}
              choice={ipiChoice}
              onChange={onIpiChoice}
            />
            {ipiChoice.kind !== "none" && (
              <div className="flex flex-col gap-8">
                <Title variant="caption" color="muted">
                  Como o IPI aparece na planilha?
                </Title>
                <Input.Radio
                  name="ipiSemantics"
                  checked={!ipiAsFraction}
                  onChange={() => setIpiAsFraction(false)}
                  label="3,25 (quer dizer 3,25%)"
                />
                <Input.Radio
                  name="ipiSemantics"
                  checked={ipiAsFraction}
                  onChange={() => setIpiAsFraction(true)}
                  label="0,0325 (também quer dizer 3,25%)"
                />
              </div>
            )}
          </Card.Body>
        </Card.Root>
      )}

      {has.simple && (
        <Card.Root inset>
          <Card.Header>
            <Card.Header.Title>ICMS, FECP e outros</Card.Header.Title>
            <Card.Header.Actions>
              <Badge.Root
                color={validTaxesCount > 0 ? "green" : "amber"}
                appearance="tinted"
              >
                <Badge.Text>
                  {validTaxesCount > 0
                    ? plural(validTaxesCount, "imposto", "impostos")
                    : "Escolha a coluna"}
                </Badge.Text>
              </Badge.Root>
            </Card.Header.Actions>
          </Card.Header>
          <Card.Body padding="compact">
            <Title variant="caption" color="muted">
              Clique em Adicionar imposto, escolha a coluna e escreva o nome. O
              sistema soma o imposto ao preço.
            </Title>
            <TaxMapper
              headers={headers}
              rows={rows}
              asFraction={taxesAsFraction}
              taxes={taxColumns}
              onChange={setTaxColumns}
            />
          </Card.Body>
        </Card.Root>
      )}

      {has.st && (
        <Card.Root inset>
          <Card.Header>
            <Card.Header.Title>
              <span className="inline-flex items-center gap-4">
                ST (substituição tributária)
                <HelpTooltip
                  label="Como o ST é calculado?"
                  content={ST_HELP}
                  position="right"
                />
              </span>
            </Card.Header.Title>
            <Card.Header.Actions>
              <Badge.Root
                color={isStMvaComplete(stMva) ? "green" : "amber"}
                appearance="tinted"
              >
                <Badge.Text>
                  {isStMvaComplete(stMva) ? "Pronto" : "Escolha as 3 colunas"}
                </Badge.Text>
              </Badge.Root>
            </Card.Header.Actions>
          </Card.Header>
          <Card.Body padding="compact">
            <Title variant="caption" color="muted">
              Escolha as três colunas e o sistema calcula o ST de cada produto.
            </Title>
            <StMvaFields
              headers={headers}
              rows={rows}
              asFraction={taxesAsFraction}
              value={stMva}
              onChange={onStMvaChange}
            />
          </Card.Body>
        </Card.Root>
      )}

      {hasConfiguredTaxes({ taxColumns, stMva }) && (
        <div className="flex flex-col gap-8">
          <Title variant="caption" color="muted">
            Como esses impostos aparecem na planilha?
          </Title>
          <Input.Radio
            name="taxesSemantics"
            checked={!taxesAsFraction}
            onChange={() => setTaxesAsFraction(false)}
            label="20,5 (quer dizer 20,5%)"
          />
          <Input.Radio
            name="taxesSemantics"
            checked={taxesAsFraction}
            onChange={() => setTaxesAsFraction(true)}
            label="0,205 (também quer dizer 20,5%)"
          />
        </div>
      )}
    </div>
  );
}
