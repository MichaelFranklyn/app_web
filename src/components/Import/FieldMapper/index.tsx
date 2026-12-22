"use client";

import { ChangeEvent, ReactNode } from "react";

import { HelpTooltip } from "@/components/HelpTooltip";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { RequiredMark, SelectOption } from "@/components/Input";
import { Title } from "@/components/Title";

import { ColumnChoice } from "@/utils/import/columns";

import { ColumnSample } from "../ColumnSample";

const FIXED = "fixed";
const NONE = "none";

interface Props {
  label: string;
  headers: string[];
  choice: ColumnChoice;
  onChange: (choice: ColumnChoice) => void;
  /** Conteúdo do tooltip de ajuda ao lado do label. */
  help?: ReactNode;
  /** Exemplo exibido como placeholder do valor fixo (ex.: "Peça"). */
  fixedExample?: string;
  /** Linhas da planilha: com elas, mostra valores reais da coluna escolhida. */
  rows?: string[][];
  /** Como exibir cada valor da amostra (ex.: converter fração em %). */
  formatSample?: (value: string) => string;
  /** Campo exigido para avançar: mostra o asterisco no label. */
  required?: boolean;
  /**
   * Resposta explícita para "a planilha não tem isso" (ex.: "Não tem na
   * planilha"): vira a primeira opção e é o que aparece sem coluna escolhida.
   */
  noneLabel?: string;
}

/** Linha de mapeamento genérica: um campo → coluna da planilha ou valor fixo. */
export function FieldMapper({
  label,
  headers,
  choice,
  onChange,
  help,
  fixedExample,
  rows,
  formatSample,
  required,
  noneLabel,
}: Props) {
  const noneOption: SelectOption | null = noneLabel
    ? { value: NONE, label: noneLabel }
    : null;
  const columnOptions: SelectOption[] = [
    ...headers.map((header, index) => ({
      value: `col:${index}`,
      label: header || `Coluna ${index + 1}`,
    })),
    { value: FIXED, label: "Usar valor fixo…" },
  ];
  const options = noneOption ? [noneOption, ...columnOptions] : columnOptions;

  const selected: SelectOption | null =
    choice.kind === "column"
      ? (columnOptions[choice.index] ?? null)
      : choice.kind === "fixed"
        ? { value: FIXED, label: "Usar valor fixo…" }
        : noneOption;

  const handleSelect = (val: SelectOption | SelectOption[] | null) => {
    const opt = Array.isArray(val) ? val[0] : val;
    if (!opt || opt.value === NONE) return onChange({ kind: "none" });
    if (opt.value === FIXED) {
      onChange({
        kind: "fixed",
        value: choice.kind === "fixed" ? choice.value : "",
      });
      return;
    }
    onChange({ kind: "column", index: Number(opt.value.replace("col:", "")) });
  };

  return (
    <div className="tablet:grid-cols-[190px_1fr] tablet:gap-8 grid items-start gap-4">
      <div className="tablet:min-h-32 inline-flex items-center gap-4 whitespace-nowrap">
        <Title variant="body-sm" weight="medium">
          {label}
          {required && <RequiredMark />}
        </Title>
        {help && (
          <HelpTooltip
            label={`O que é ${label}?`}
            content={help}
            position="right"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Input.Select
          options={options}
          value={selected}
          onChange={handleSelect}
          variant="single"
          placeholder="Selecione a coluna"
          disabledClear={noneOption !== null && choice.kind === "none"}
        />
        {rows && (
          <ColumnSample rows={rows} choice={choice} format={formatSample} />
        )}
        {choice.kind === "fixed" && (
          <Card.Root inset>
            <Card.Body padding="sm">
              <Input.Text
                label="Valor fixo"
                value={choice.value}
                placeholder={
                  fixedExample
                    ? `Ex: ${fixedExample}`
                    : `Valor para ${label.toLowerCase()}`
                }
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  onChange({ kind: "fixed", value: e.target.value })
                }
              />
              <Title variant="caption" color="muted">
                {choice.value.trim()
                  ? `Todas as linhas da planilha usarão "${choice.value.trim()}" como ${label.toLowerCase()}.`
                  : "O mesmo valor será aplicado a todas as linhas da planilha."}
              </Title>
            </Card.Body>
          </Card.Root>
        )}
      </div>
    </div>
  );
}
