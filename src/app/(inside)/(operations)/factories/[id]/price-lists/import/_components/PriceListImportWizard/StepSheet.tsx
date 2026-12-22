import { Card } from "@/components/Card";
import { Import } from "@/components/Import";
import { Alert } from "@/components/Alert";
import { Input } from "@/components/Input";
import { Loading } from "@/components/Loading";
import { Stepper } from "@/components/Stepper";
import { Title } from "@/components/Title";
import { CheckCircle2 } from "lucide-react";

import { ImportModeChoice } from "./ImportModeChoice";
import { ActivePriceList } from "../../../_shared/interface";
import { ImportMode } from "./interface";
import { downloadExampleSheet } from "./template";

interface StepSheetProps {
  file: File[];
  extracting: boolean;
  onFiles: (files: File[]) => void;
  ready: boolean;
  templateApplied: boolean;
  activeLists: ActivePriceList[];
  mode: ImportMode;
  setMode: (mode: ImportMode) => void;
}

export function StepSheet({
  file,
  extracting,
  onFiles,
  ready,
  templateApplied,
  activeLists,
  mode,
  setMode,
}: StepSheetProps) {
  return (
    <div className="flex flex-col gap-12">
      <Stepper.Intro
        step={1}
        total={7}
        title="Envie a planilha de preços da fábrica"
      >
        Escolha o arquivo que a fábrica mandou. O sistema lê os preços e você
        confere nos próximos passos.
      </Stepper.Intro>
      {/* Primeira pergunta: muda o que os passos seguintes pedem (nível ×
          grupo de clientes) e o que acontece com a tabela vigente. */}
      {activeLists.length > 0 && (
        <ImportModeChoice
          mode={mode}
          onChange={setMode}
          disabled={extracting}
        />
      )}
      <Input.Archive
        variant="single"
        accept=".csv,.xlsx,.xls,.pdf"
        hint="Arquivo Excel ou PDF."
        value={file}
        disabled={extracting}
        onChange={onFiles}
      />
      {extracting && (
        <Card.Root inset>
          <Card.Body padding="sm" className="flex-row items-center">
            <Loading.Spinner size="sm" colorClass="amber" />
            <Title variant="body" color="muted">
              Lendo o arquivo… Pode levar alguns segundos.
            </Title>
          </Card.Body>
        </Card.Root>
      )}
      {!extracting && ready && (
        <Alert.Root variant="success">
          <Alert.Icon icon={CheckCircle2} />
          <Alert.Content>
            <Alert.Description>
              {templateApplied
                ? "Arquivo lido. Usamos as escolhas que você salvou para esta fábrica. Clique em Próximo para conferir."
                : "Arquivo lido. Clique em Próximo para conferir."}
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      {!extracting && !ready && (
        <Import.TemplateDownload
          title="Não tem a planilha da fábrica?"
          description="Baixe este modelo, preencha com os preços e envie aqui."
          onDownload={downloadExampleSheet}
        />
      )}
    </div>
  );
}
