import { Card } from "@/components/Card";
import { SampleRow } from "@/components/SampleRow";
import { Title } from "@/components/Title";
import { formatMoney, formatQuantity } from "@/utils/format/masks";

import { ImportPreviewRow } from "./preview";

interface Props {
  rows: ImportPreviewRow[];
  pricesPerUnit: boolean;
  title?: string;
}

const priceText = (
  row: ImportPreviewRow,
  sheetPrice: number,
  pricesPerUnit: boolean
): string => {
  if (row.unitPerPack === 1) return formatMoney(sheetPrice);
  const packPrice = pricesPerUnit ? sheetPrice * row.unitPerPack : sheetPrice;
  // O preço de cada unidade ao lado denuncia a resposta errada: torneira a
  // R$ 0,12 cada salta aos olhos.
  return `${formatMoney(packPrice)} a embalagem com ${formatQuantity(
    row.unitPerPack
  )} (${formatMoney(packPrice / row.unitPerPack)} cada)`;
};

/**
 * Produtos reais da planilha com o preço do jeito que vai ser gravado. É a
 * conferência que faltava: ver "Torneira — R$ 16,92 a caixa" e reconhecer o
 * valor, em vez de confiar no nome da coluna.
 */
export function PricePreview({
  rows,
  pricesPerUnit,
  title = "Produtos de exemplo",
}: Props) {
  if (rows.length === 0) return null;
  return (
    <Card.Root inset>
      <Card.Body padding="sm">
        <Title variant="heading-sm">{title}</Title>
        <div className="flex flex-col">
          {rows.map((row, index) => (
            <SampleRow
              key={`${row.sku}-${index}`}
              label={row.name}
              detail={`Código ${row.sku}`}
            >
              {row.prices.map((price) => (
                <Title key={price.tierName} variant="body-sm">
                  {price.tierName}:{" "}
                  {priceText(row, price.unitPrice, pricesPerUnit)}
                </Title>
              ))}
            </SampleRow>
          ))}
        </div>
      </Card.Body>
    </Card.Root>
  );
}
