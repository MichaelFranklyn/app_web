import { Alert } from "@/components/Alert";
import { BulletList } from "@/components/BulletList";
import { Card } from "@/components/Card";
import { SheetPreview } from "@/components/Import";
import { Input } from "@/components/Input";
import { SelectOption } from "@/components/Input";
import { Stepper } from "@/components/Stepper";
import { Title } from "@/components/Title";
import { SheetMatrix, WorkbookData } from "@/utils/import/reader";
import { plural } from "@/utils/format/plural";
import { Info } from "lucide-react";
import { ComponentProps } from "react";

type SheetData = ComponentProps<typeof SheetPreview>["data"];

interface StepReadingProps {
  matrix: SheetMatrix;
  data: SheetData;
  workbook: WorkbookData | null;
  sheetName: string | null;
  sheetOptions: SelectOption[];
  onSheetChange: (name: string) => void;
  headerOptions: SelectOption[];
  headerIndex: number;
  applyHeader: (source: SheetMatrix, index: number) => void;
  unreadable: string[];
}

const firstOption = (
  value: SelectOption | SelectOption[] | null
): SelectOption | null => (Array.isArray(value) ? (value[0] ?? null) : value);

/**
 * Uma pergunta só: "a tabela está certa?". A planilha vem primeiro; os ajustes
 * (aba e linha dos títulos) ficam embaixo, porque quase sempre o palpite do
 * sistema acerta e quem não precisa deles não deve ter de entendê-los.
 */
export function StepReading({
  matrix,
  data,
  workbook,
  sheetName,
  sheetOptions,
  onSheetChange,
  headerOptions,
  headerIndex,
  applyHeader,
  unreadable,
}: StepReadingProps) {
  const hasManySheets = (workbook?.sheetNames.length ?? 0) > 1;

  return (
    <div className="flex flex-col gap-16">
      <Stepper.Intro step={2} total={7} title="A planilha está certa?">
        Estes são os primeiros produtos do arquivo. Se cada informação está
        embaixo do título certo, clique em Próximo.
      </Stepper.Intro>

      <div className="flex flex-col gap-8">
        <SheetPreview data={data} />
        <Title variant="body-sm" color="muted">
          {plural(data.rows.length, "linha encontrada", "linhas encontradas")}{" "}
          no arquivo.
        </Title>
      </div>

      {unreadable.length > 0 && (
        <Alert.Root variant="warning">
          <Alert.Icon icon={Info} />
          <Alert.Content>
            <Alert.Title>
              {plural(
                unreadable.length,
                "produto não pôde ser lido no PDF",
                "produtos não puderam ser lidos no PDF"
              )}
            </Alert.Title>
            <Alert.Description>
              Eles não entram na importação. Depois, cadastre à mão:
              <BulletList.Root className="mt-4">
                {unreadable.map((desc, i) => (
                  <BulletList.Item key={`${desc}-${i}`}>{desc}</BulletList.Item>
                ))}
              </BulletList.Root>
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      <Card.Root inset>
        <Card.Body padding="sm" className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <Title variant="body-md" weight="medium">
              A tabela apareceu errada?
            </Title>
            <Title variant="body-sm" color="muted">
              Corrija aqui. Se está tudo certo, não precisa mexer.
            </Title>
          </div>

          <div className="tablet:grid-cols-2 grid gap-12">
            {hasManySheets && (
              <Input.Select
                label="Em qual aba do arquivo estão os preços?"
                placeholder="Escolha a aba"
                options={sheetOptions}
                value={sheetOptions.find((o) => o.value === sheetName) ?? null}
                variant="single"
                disabledClear
                onChange={(value: SelectOption | SelectOption[] | null) => {
                  const option = firstOption(value);
                  if (option) onSheetChange(String(option.value));
                }}
              />
            )}
            <Input.Select
              label="Em qual linha estão os títulos (Código, Preço…)?"
              placeholder="Escolha a linha dos títulos"
              options={headerOptions}
              value={
                headerOptions.find((o) => o.value === String(headerIndex)) ??
                null
              }
              variant="single"
              disabledClear
              onChange={(value: SelectOption | SelectOption[] | null) => {
                const option = firstOption(value);
                if (option) applyHeader(matrix, Number(option.value));
              }}
            />
          </div>
        </Card.Body>
      </Card.Root>
    </div>
  );
}
