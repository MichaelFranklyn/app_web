import { Alert } from "@/components/Alert";
import { plural } from "@/utils/format/plural";
import { CheckCircle2, Info } from "lucide-react";

import { DefaultedPackView } from "./DefaultedPackView";
import { ImportPriceListResult } from "../../_shared/interface";
import { LeftOutView } from "./LeftOutView";
import { ResultView } from "./ResultView";

interface PriceListImportResultProps {
  result: ImportPriceListResult;
  skipped: { sku: string; name: string; reason: string }[];
  unreadable: string[];
  defaultedPack: { sku: string; name: string }[];
}

export function PriceListImportResult({
  result,
  skipped,
  unreadable,
  defaultedPack,
}: PriceListImportResultProps) {
  return (
    <div className="flex flex-col gap-12">
      {result.failed > 0 ? (
        <Alert.Root variant="warning">
          <Alert.Icon icon={Info} />
          <Alert.Content>
            <Alert.Title>Importação parcial</Alert.Title>
            <Alert.Description>
              A tabela &quot;{result.listName}&quot; foi criada, mas{" "}
              {plural(result.failed, "linha falhou", "linhas falharam")} — veja
              os motivos abaixo. Você pode corrigir o arquivo e importar de
              novo: produtos já criados são reaproveitados e os preços são
              atualizados.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      ) : skipped.length > 0 || unreadable.length > 0 ? (
        <Alert.Root variant="warning">
          <Alert.Icon icon={Info} />
          <Alert.Content>
            <Alert.Title>
              Tabela importada — mas{" "}
              {plural(
                skipped.length + unreadable.length,
                "linha ficou",
                "linhas ficaram"
              )}{" "}
              de fora
            </Alert.Title>
            <Alert.Description>
              A tabela &quot;{result.listName}&quot; está ativa com{" "}
              {plural(result.totalRows, "linha", "linhas")}. As linhas abaixo
              NÃO entraram — confira se há produtos que precisam ser cadastrados
              à mão ou ajustados no arquivo.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      ) : (
        <Alert.Root variant="success">
          <Alert.Icon icon={CheckCircle2} />
          <Alert.Content>
            <Alert.Title>Tabela importada com sucesso</Alert.Title>
            <Alert.Description>
              A tabela &quot;{result.listName}&quot; está ativa com{" "}
              {plural(result.totalRows, "linha", "linhas")} do arquivo — nenhuma
              ficou de fora.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      <ResultView result={result} />
      {defaultedPack.length > 0 && <DefaultedPackView items={defaultedPack} />}
      {(skipped.length > 0 || unreadable.length > 0) && (
        <LeftOutView skipped={skipped} unreadable={unreadable} />
      )}
    </div>
  );
}
