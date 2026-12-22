import { Alert } from "@/components/Alert";
import { ChoiceCardGroup } from "@/components/ChoiceCard";
import { Emphasis } from "@/components/Emphasis";
import { Input, SelectOption } from "@/components/Input";
import { Stepper } from "@/components/Stepper";
import { AlertTriangle, Info } from "lucide-react";
import { ChangeEvent } from "react";

import { ActivePriceList } from "../../../_shared/interface";
import { listLabel } from "../../../_shared/utils";
import { TargetMode } from "./interface";

interface Props {
  activeLists: ActivePriceList[];
  mode: TargetMode;
  onMode: (mode: TargetMode) => void;
  target: ActivePriceList | null;
  onTarget: (id: string | null) => void;
  listName: string;
  onListName: (name: string) => void;
  region: string;
  onRegion: (region: string) => void;
  validFrom: Date | null;
  onValidFrom: (date: Date | null) => void;
  validUntil: Date | null;
  onValidUntil: (date: Date | null) => void;
  /** Tabela da mesma região, que deixa de valer quando a nova entra. */
  replacedList: ActivePriceList | null;
  disabled: boolean;
}

const MODE_OPTIONS: { value: TargetMode; label: string; hint: string }[] = [
  {
    value: "add",
    label: "Completar uma tabela que já existe",
    hint: "Coloca estes preços nela. Os outros produtos e níveis não mudam.",
  },
  {
    value: "new",
    label: "Criar uma tabela nova",
    hint: "Fica só com os produtos destes orçamentos.",
  },
];

const toDate = (value: unknown) => (value instanceof Date ? value : null);

export function StepTarget({
  activeLists,
  mode,
  onMode,
  target,
  onTarget,
  listName,
  onListName,
  region,
  onRegion,
  validFrom,
  onValidFrom,
  validUntil,
  onValidUntil,
  replacedList,
  disabled,
}: Props) {
  const listOptions: SelectOption[] = activeLists.map((list) => ({
    value: list.id,
    label: listLabel(list),
  }));

  return (
    <div className="flex flex-col gap-20">
      <Stepper.Intro step={3} total={4} title="Onde colocar os preços">
        {activeLists.length > 0
          ? "Escolha se os preços entram em uma tabela que já existe ou em uma nova."
          : "Dê um nome para a tabela e diga a partir de quando ela vale."}
      </Stepper.Intro>

      {activeLists.length > 0 && (
        <ChoiceCardGroup
          aria-label="Onde colocar os preços"
          className="tablet:grid-cols-2"
          options={MODE_OPTIONS}
          value={mode}
          onChange={(value) => {
            if (!disabled) onMode(value);
          }}
        />
      )}

      {mode === "add" ? (
        <>
          {activeLists.length > 1 && (
            <Input.Select
              label="Tabela que recebe os preços"
              required
              placeholder="Escolha a tabela"
              options={listOptions}
              value={listOptions.find((o) => o.value === target?.id) ?? null}
              variant="single"
              disabledClear
              disabled={disabled}
              onChange={(val: SelectOption | SelectOption[] | null) => {
                const opt = Array.isArray(val) ? val[0] : val;
                onTarget(opt ? String(opt.value) : null);
              }}
            />
          )}
          {target && (
            <Alert.Root variant="info">
              <Alert.Icon icon={Info} />
              <Alert.Content>
                <Alert.Description>
                  Os preços entram na tabela{" "}
                  <Emphasis>{listLabel(target)}</Emphasis>. Se um produto já
                  tiver preço no mesmo nível, vale o do orçamento.
                </Alert.Description>
              </Alert.Content>
            </Alert.Root>
          )}
        </>
      ) : (
        <>
          <Input.Text
            label="Nome da tabela"
            required
            value={listName}
            placeholder="Ex: LISTA 39 - NORDESTE"
            maxLength={100}
            disabled={disabled}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onListName(e.target.value)
            }
          />
          <Input.Text
            label="Estado ou região"
            value={region}
            placeholder="Em branco, vale para todos"
            disabled={disabled}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onRegion(e.target.value)
            }
          />
          <div className="grid grid-cols-2 gap-8">
            <Input.Date
              label="Vale a partir de"
              required
              value={validFrom}
              disabled={disabled}
              onChange={(date: unknown) => onValidFrom(toDate(date))}
            />
            <Input.Date
              label="Vale até"
              value={validUntil}
              disabled={disabled}
              onChange={(date: unknown) => onValidUntil(toDate(date))}
            />
          </div>
          {replacedList && (
            <Alert.Root variant="warning">
              <Alert.Icon icon={AlertTriangle} />
              <Alert.Content>
                <Alert.Title>
                  A tabela {listLabel(replacedList)} deixa de valer
                </Alert.Title>
                <Alert.Description>
                  A nova entra no lugar dela. Produto que não está nos
                  orçamentos fica sem preço. Para manter os outros preços,
                  escolha{" "}
                  <Emphasis>Completar uma tabela que já existe</Emphasis>.
                </Alert.Description>
              </Alert.Content>
            </Alert.Root>
          )}
        </>
      )}
    </div>
  );
}
