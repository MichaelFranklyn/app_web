"use client";

import { Plus, Trash2 } from "lucide-react";
import { ChangeEvent } from "react";

import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { SelectOption } from "@/components/Input";
import { ColumnSample } from "@/components/Import";
import { Title } from "@/components/Title";

import { tierConflicts } from "./build";
import { ImportMode, TierColumn } from "./interface";
import { findStaleListColumns } from "./wizardGuess";

interface Props {
  headers: string[];
  tiers: TierColumn[];
  onChange: (tiers: TierColumn[]) => void;
  /** Linhas da planilha, para mostrar valores reais de cada coluna. */
  rows: string[][];
  /** Em "outro grupo de clientes" o nível É o grupo — o texto fala disso. */
  mode: ImportMode;
}

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : String(Math.random());

export function TierMapper({ headers, tiers, onChange, rows, mode }: Props) {
  const isGroup = mode === "group";
  const nameLabel = isGroup ? "Nome do grupo de clientes" : "Nome deste preço";
  const columnOptions: SelectOption[] = headers.map((header, index) => ({
    value: String(index),
    label: header || `Coluna ${index + 1}`,
  }));

  // Colunas de uma lista anterior (ex.: "LISTA 38" ao lado de "LISTA 39"):
  // escolhê-las como nível importa preços desatualizados. Avisamos inline.
  const staleByIndex = new Map(
    findStaleListColumns(headers).map((stale) => [stale.index, stale])
  );

  // Nível repetido: mesmo nome (o segundo apagaria o primeiro) ou mesma coluna
  // (dois níveis com o mesmo preço). Bloqueia salvar/importar; aqui, aponta.
  const { duplicateNames, duplicateColumns } = tierConflicts(tiers);

  const update = (id: string, patch: Partial<TierColumn>) =>
    onChange(tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const remove = (id: string) => onChange(tiers.filter((t) => t.id !== id));

  const add = () =>
    onChange([...tiers, { id: newId(), columnIndex: null, tierName: "" }]);

  return (
    <div className="flex flex-col gap-8">
      {tiers.map((tier, position) => {
        const stale =
          tier.columnIndex !== null
            ? staleByIndex.get(tier.columnIndex)
            : undefined;
        return (
          <div key={tier.id} className="flex flex-col gap-4">
            <div className="tablet:grid-cols-[1fr_1fr_auto] grid grid-cols-[1fr_auto] items-end gap-8">
              <Input.Select
                label="Coluna do preço na planilha"
                required
                options={columnOptions}
                value={
                  columnOptions.find(
                    (o) => o.value === String(tier.columnIndex)
                  ) ?? null
                }
                variant="single"
                placeholder="Escolha a coluna"
                onChange={(val: SelectOption | SelectOption[] | null) => {
                  const opt = Array.isArray(val) ? val[0] : val;
                  const columnIndex = opt ? Number(opt.value) : null;
                  // O nome acompanha a coluna enquanto for a sugestão (vazio ou
                  // igual ao cabeçalho da coluna anterior); nome digitado fica.
                  const previousHeader =
                    tier.columnIndex !== null
                      ? (headers[tier.columnIndex] ?? "")
                      : "";
                  const isSuggestion =
                    tier.tierName.trim() === "" ||
                    tier.tierName.trim() === previousHeader.trim();
                  const suggested =
                    isSuggestion && columnIndex !== null
                      ? (headers[columnIndex] ?? "")
                      : tier.tierName;
                  update(tier.id, { columnIndex, tierName: suggested });
                }}
              />
              <Input.Text
                label={nameLabel}
                required
                value={tier.tierName}
                placeholder={isGroup ? "Ex: Interior" : "Ex: Ouro"}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  update(tier.id, { tierName: e.target.value })
                }
              />
              <Button.Root
                type="button"
                appearance="ghost"
                color="red"
                size="sm"
                aria-label={`Remover preço ${position + 1}`}
                onClick={() => remove(tier.id)}
              >
                <Button.Icon icon={Trash2} />
              </Button.Root>
            </div>
            <ColumnSample
              rows={rows}
              choice={
                tier.columnIndex !== null
                  ? { kind: "column", index: tier.columnIndex }
                  : undefined
              }
            />
            {duplicateColumns.has(tier.id) && (
              <Title variant="caption" color="orange">
                ⚠ Você já escolheu esta coluna acima ou abaixo. Escolha outra.
              </Title>
            )}
            {duplicateNames.has(tier.id) && (
              <Title variant="caption" color="orange">
                ⚠ Este nome já foi usado. Escreva um nome diferente.
              </Title>
            )}
            {stale && (
              <Title variant="caption" color="orange">
                ⚠ Esta parece ser a lista antiga ({stale.listNumber}). A mais
                nova é a {stale.latestNumber}.
              </Title>
            )}
          </div>
        );
      })}

      <div>
        <Button.Root
          type="button"
          appearance="outline"
          color="neutral"
          size="sm"
          onClick={add}
        >
          <Button.Icon icon={Plus} />
          <Button.Title>
            {isGroup ? "Adicionar outro grupo" : "Adicionar outro preço"}
          </Button.Title>
        </Button.Root>
      </div>
    </div>
  );
}
