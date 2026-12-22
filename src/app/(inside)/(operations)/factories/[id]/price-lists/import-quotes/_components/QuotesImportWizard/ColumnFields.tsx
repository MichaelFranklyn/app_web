import { Input, SelectOption } from "@/components/Input";

import { QuoteColumns, QuoteGrid } from "./interface";

interface Props {
  grid: QuoteGrid;
  columns: QuoteColumns;
  onChange: (columns: QuoteColumns) => void;
}

const FIELDS: {
  key: keyof QuoteColumns;
  label: string;
  required: boolean;
}[] = [
  { key: "sku", label: "Código do produto", required: true },
  { key: "name", label: "Nome do produto", required: false },
  { key: "price", label: "Preço do produto", required: true },
];

/** Título da coluna com um valor dela: muito orçamento vem sem título. */
const columnOptions = ({ headers, rows }: QuoteGrid): SelectOption[] => {
  const count = Math.max(headers.length, ...rows.map((row) => row.length));
  return Array.from({ length: count }, (_, index) => {
    const sample = rows.find((row) => row[index]?.trim())?.[index].trim();
    const header = headers[index]?.trim() || `Coluna ${index + 1}`;
    return {
      value: String(index),
      label: sample ? `${header} (ex.: ${sample})` : header,
    };
  });
};

/** Onde estão código, nome e preço, quando o sistema não achou sozinho. */
export function ColumnFields({ grid, columns, onChange }: Props) {
  const options = columnOptions(grid);
  return (
    <div className="tablet:grid-cols-3 grid gap-12">
      {FIELDS.map(({ key, label, required }) => (
        <Input.Select
          key={key}
          label={label}
          required={required}
          placeholder="Escolha a coluna"
          options={options}
          value={options.find((o) => o.value === String(columns[key])) ?? null}
          variant="single"
          disabledClear={required}
          onChange={(val: SelectOption | SelectOption[] | null) => {
            const opt = Array.isArray(val) ? val[0] : val;
            onChange({ ...columns, [key]: opt ? Number(opt.value) : null });
          }}
        />
      ))}
    </div>
  );
}
