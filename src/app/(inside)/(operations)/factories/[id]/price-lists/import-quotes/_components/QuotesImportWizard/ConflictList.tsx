import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input, SelectOption } from "@/components/Input";
import { Title } from "@/components/Title";
import { formatMoney } from "@/utils/format/masks";
import { plural } from "@/utils/format/plural";
import { useState } from "react";

import { PriceConflict } from "./interface";

interface Props {
  conflicts: PriceConflict[];
  onChoose: (key: string, price: number) => void;
}

const PREVIEW_COUNT = 10;

/** Produtos com preços diferentes no mesmo nível: a pessoa diz qual vale. */
export function ConflictList({ conflicts, onChoose }: Props) {
  const [showsAll, setShowsAll] = useState(false);
  const visible = showsAll ? conflicts : conflicts.slice(0, PREVIEW_COUNT);

  return (
    <Card.Root inset tone="transparent">
      <Card.Body padding="compact" className="flex flex-col gap-16">
        <div className="flex flex-col gap-4">
          <Title variant="body-sm" weight="semibold">
            {plural(
              conflicts.length,
              "produto com preços diferentes",
              "produtos com preços diferentes"
            )}
          </Title>
          <Title variant="body-xs" color="muted">
            O mesmo produto apareceu em mais de um orçamento do mesmo nível. Já
            escolhemos o preço do último arquivo. Troque se precisar.
          </Title>
        </div>

        {visible.map((conflict) => {
          const options: SelectOption[] = conflict.options.map((o) => ({
            value: String(o.price),
            label: `${formatMoney(o.price)} (${o.fileName})`,
          }));
          return (
            <Input.Select
              key={conflict.key}
              label={`${conflict.sku} · ${conflict.name} · ${conflict.tierName}`}
              placeholder="Escolha o preço"
              options={options}
              value={
                options.find((o) => o.value === String(conflict.selected)) ??
                null
              }
              variant="single"
              disabledClear
              onChange={(val: SelectOption | SelectOption[] | null) => {
                const opt = Array.isArray(val) ? val[0] : val;
                if (opt) onChoose(conflict.key, Number(opt.value));
              }}
            />
          );
        })}

        {!showsAll && conflicts.length > PREVIEW_COUNT && (
          <div>
            <Button.Root
              type="button"
              appearance="ghost"
              color="neutral"
              size="sm"
              onClick={() => setShowsAll(true)}
            >
              <Button.Title>Mostrar todos</Button.Title>
            </Button.Root>
          </div>
        )}
      </Card.Body>
    </Card.Root>
  );
}
