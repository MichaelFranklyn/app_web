import { Input } from "@/components/Input";
import { Stepper } from "@/components/Stepper";

import { QuoteColumns, QuoteFile } from "./interface";
import { QuoteCard } from "./QuoteCard";

interface Props {
  files: QuoteFile[];
  tierOptions: string[];
  isDerivedTier: (name: string) => boolean;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onColumns: (id: string, columns: QuoteColumns) => void;
  onTier: (id: string, tierName: string, isTypingTier: boolean) => void;
}

export function StepQuotes({
  files,
  tierOptions,
  isDerivedTier,
  onAdd,
  onRemove,
  onColumns,
  onTier,
}: Props) {
  return (
    <div className="flex flex-col gap-20">
      <Stepper.Intro step={1} total={4} title="Envie os orçamentos">
        A fábrica limita quantos produtos cabem em cada orçamento? Envie quantos
        arquivos precisar. Depois, diga de qual nível comercial é cada um.
      </Stepper.Intro>

      {/* `value` vazio: cada arquivo aparece no cartão dele, logo abaixo. */}
      <Input.Archive
        variant="multi"
        accept=".csv,.xlsx,.xls,.pdf"
        hint="Arquivos Excel ou PDF. Pode enviar vários de uma vez."
        value={[]}
        onChange={onAdd}
      />

      {files.map((file) => (
        <QuoteCard
          key={file.id}
          file={file}
          tierOptions={tierOptions}
          isDerivedTier={isDerivedTier(file.tierName)}
          onRemove={() => onRemove(file.id)}
          onColumns={(columns) => onColumns(file.id, columns)}
          onTier={(name, isTyping) => onTier(file.id, name, isTyping)}
        />
      ))}
    </div>
  );
}
