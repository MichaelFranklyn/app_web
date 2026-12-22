import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Loading } from "@/components/Loading";
import { Title } from "@/components/Title";
import { formatMoney } from "@/utils/format/masks";
import { plural } from "@/utils/format/plural";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { ColumnFields } from "./ColumnFields";
import { QuoteColumns, QuoteFile } from "./interface";
import { TierField } from "./TierField";
import { countPriced, hasRequiredColumns } from "./utils";

interface Props {
  file: QuoteFile;
  tierOptions: string[];
  isDerivedTier: boolean;
  onRemove: () => void;
  onColumns: (columns: QuoteColumns) => void;
  onTier: (tierName: string, isTyping: boolean) => void;
}

/** Um orçamento enviado: o que foi lido dele e para qual nível ele vale. */
export function QuoteCard({
  file,
  tierOptions,
  isDerivedTier,
  onRemove,
  onColumns,
  onTier,
}: Props) {
  const [showsColumns, setShowsColumns] = useState(false);
  const { status, grid, columns, items } = file;
  const total = countPriced(items);
  const example = items.find((item) => item.sku && item.price !== null);
  const needsColumns = !hasRequiredColumns(columns) || total === 0;

  return (
    <Card.Root inset tone="transparent">
      <Card.Body padding="compact" className="flex flex-col gap-16">
        <div className="flex items-start justify-between gap-12">
          <div className="flex min-w-0 flex-col gap-4">
            <Title variant="body-sm" weight="semibold" className="break-words">
              {file.fileName}
            </Title>
            {status === "reading" && (
              <div className="flex items-center gap-8" role="status">
                <Loading.Spinner size="sm" />
                <Title variant="body-xs" color="muted">
                  Lendo o orçamento...
                </Title>
              </div>
            )}
            {status === "error" && (
              <Title variant="body-xs" color="warning" role="alert">
                {file.error} Remova este arquivo para continuar.
              </Title>
            )}
            {status === "ready" && total > 0 && (
              <Title variant="body-xs" color="muted">
                {plural(total, "produto com preço", "produtos com preço")}
              </Title>
            )}
            {status === "ready" && total === 0 && (
              <Title variant="body-xs" color="warning">
                {grid
                  ? "Não achamos os preços. Mostre abaixo onde eles estão."
                  : "Nenhum produto com preço neste arquivo. Remova para continuar."}
              </Title>
            )}
            {status === "ready" && example && example.price !== null && (
              <Title variant="body-xs" color="muted" className="break-words">
                Exemplo:{" "}
                {[example.sku, example.name, formatMoney(example.price)]
                  .filter(Boolean)
                  .join(" · ")}
              </Title>
            )}
          </div>
          <Button.Root
            type="button"
            appearance="ghost"
            color="neutral"
            size="sm"
            aria-label={`Remover ${file.fileName}`}
            onClick={onRemove}
          >
            <Button.Icon icon={Trash2} />
            <Button.Title>Remover</Button.Title>
          </Button.Root>
        </div>

        {status === "ready" && grid && (needsColumns || showsColumns) && (
          <ColumnFields grid={grid} columns={columns} onChange={onColumns} />
        )}

        {status === "ready" && total > 0 && (
          <TierField
            tierName={file.tierName}
            isTyping={file.isTypingTier}
            options={tierOptions}
            isDerived={isDerivedTier}
            onChange={onTier}
          />
        )}

        {status === "ready" && grid && !needsColumns && !showsColumns && (
          <div>
            <Button.Root
              type="button"
              appearance="ghost"
              color="neutral"
              size="sm"
              onClick={() => setShowsColumns(true)}
            >
              <Button.Title>O exemplo está errado? Corrigir</Button.Title>
            </Button.Root>
          </div>
        )}
      </Card.Body>
    </Card.Root>
  );
}
