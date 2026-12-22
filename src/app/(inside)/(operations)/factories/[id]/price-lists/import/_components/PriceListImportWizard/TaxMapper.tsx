"use client";

import { Plus, Trash2 } from "lucide-react";
import { ChangeEvent } from "react";

import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { SelectOption } from "@/components/Input";
import { ColumnSample } from "@/components/Import";

import { TaxColumn } from "./interface";
import { formatRateSample } from "./preview";

interface Props {
  headers: string[];
  taxes: TaxColumn[];
  onChange: (taxes: TaxColumn[]) => void;
  /** Linhas da planilha, para mostrar as alíquotas reais de cada coluna. */
  rows: string[][];
  asFraction: boolean;
}

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : String(Math.random());

export function TaxMapper({
  headers,
  taxes,
  onChange,
  rows,
  asFraction,
}: Props) {
  const columnOptions: SelectOption[] = headers.map((header, index) => ({
    value: String(index),
    label: header || `Coluna ${index + 1}`,
  }));

  const update = (id: string, patch: Partial<TaxColumn>) =>
    onChange(taxes.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const remove = (id: string) => onChange(taxes.filter((t) => t.id !== id));

  const add = () =>
    onChange([...taxes, { id: newId(), columnIndex: null, taxName: "" }]);

  return (
    <div className="flex flex-col gap-8">
      {taxes.map((tax, position) => (
        <div key={tax.id} className="flex flex-col gap-4">
          <div className="tablet:grid-cols-[1fr_1fr_auto] grid grid-cols-[1fr_auto] items-end gap-8">
            <Input.Select
              label="Coluna do imposto na planilha"
              required
              options={columnOptions}
              value={
                columnOptions.find(
                  (o) => o.value === String(tax.columnIndex)
                ) ?? null
              }
              variant="single"
              placeholder="Escolha a coluna"
              onChange={(val: SelectOption | SelectOption[] | null) => {
                const opt = Array.isArray(val) ? val[0] : val;
                const columnIndex = opt ? Number(opt.value) : null;
                // Sugere o nome do imposto a partir do cabeçalho, se ainda vazio.
                const suggested =
                  !tax.taxName && columnIndex !== null
                    ? (headers[columnIndex] ?? "")
                    : tax.taxName;
                update(tax.id, { columnIndex, taxName: suggested });
              }}
            />
            <Input.Text
              label="Nome do imposto"
              required
              value={tax.taxName}
              placeholder="Ex: ICMS"
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                update(tax.id, { taxName: e.target.value })
              }
            />
            <Button.Root
              type="button"
              appearance="ghost"
              color="red"
              size="sm"
              aria-label={`Remover imposto ${position + 1}`}
              onClick={() => remove(tax.id)}
            >
              <Button.Icon icon={Trash2} />
            </Button.Root>
          </div>
          <ColumnSample
            rows={rows}
            choice={
              tax.columnIndex !== null
                ? { kind: "column", index: tax.columnIndex }
                : undefined
            }
            format={(value) => formatRateSample(value, asFraction)}
          />
        </div>
      ))}

      <div>
        <Button.Root
          type="button"
          appearance="outline"
          color="neutral"
          size="sm"
          onClick={add}
        >
          <Button.Icon icon={Plus} />
          <Button.Title>Adicionar imposto</Button.Title>
        </Button.Root>
      </div>
    </div>
  );
}
