"use client";

import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Loading } from "@/components/Loading";
import { Modal } from "@/components/Modal";
import { QueryError } from "@/components/QueryError";
import { getBrtTodayIso } from "@/utils/format/date";
import { CircleCheck, CircleHelp, MousePointerClick } from "lucide-react";
import { useEffect, useRef } from "react";

import { PdfImportFile } from "../../interface";
import { PdfPageView } from "./_components/PdfPageView";
import { PdfTeachResult } from "./_components/PdfTeachResult";
import { PdfTeachStepChips } from "./_components/PdfTeachStepChips";
import { PdfTeachSteps } from "./_components/PdfTeachSteps";
import { PdfTeachField } from "./interface";
import { usePdfTeach } from "./usePdfTeach";
import { teachCandidate, teachReading } from "./utils";

interface Props {
  batchId: string;
  file: PdfImportFile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fechou sem salvar: quem abriu sozinho não insiste neste lote. */
  onDismiss?: () => void;
}

/**
 * "Mostre onde fica": a página do PDF ao lado de tudo o que a leitura tira dele. A pessoa
 * clica em cada campo (ou diz que o PDF não o traz); cada clique
 * responde um passo e já mostra o que o sistema leu ali. Salvar ensina a
 * fábrica e relê o PDF — e o resultado aparece campo a campo, no mesmo modal.
 */
export function PdfTeachModal({
  batchId,
  file,
  open,
  onOpenChange,
  onDismiss,
}: Props) {
  const teach = usePdfTeach({ batchId, file, open });
  const today = getBrtTodayIso();
  const readingOf = (field: PdfTeachField) => teachReading(field, file, today);

  const currentIndex = teach.steps.findIndex(
    (step) => step.field === teach.current
  );
  const currentStep = currentIndex >= 0 ? teach.steps[currentIndex] : null;
  const candidate =
    teach.current && teach.pageData
      ? teachCandidate(teach.current, file, teach.pageData.words)
      : null;

  // Marcou um campo e o passo andou: a lista ao lado rola até o passo novo,
  // sem mexer na página do PDF (cada coluna rola sozinha).
  const stepsRef = useRef<HTMLDivElement>(null);
  const currentField = teach.current;
  useEffect(() => {
    if (!currentField) return;
    stepsRef.current
      ?.querySelector<HTMLElement>('[aria-current="step"]')
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [currentField]);

  const handleOpenChange = (value: boolean) => {
    if (teach.saving) return;
    if (!value) {
      if (!teach.result) onDismiss?.();
      teach.reset();
    }
    onOpenChange(value);
  };

  return (
    <Modal.Root open={open} onOpenChange={handleOpenChange}>
      <Modal.Content size="7xl">
        <Modal.Header
          title="Mostre onde fica cada informação"
          description={
            teach.result
              ? `Relemos ${file.fileName} com o que você mostrou.`
              : "Vale para os próximos pedidos desta fábrica."
          }
        />
        {/* O corpo não rola: o modal fica na altura da tela e cada parte rola
            no seu espaço — no desktop a página do PDF e a lista de passos,
            cada uma na sua coluna; abaixo dele, só a página do PDF. */}
        <Modal.Body
          className={
            teach.result
              ? "flex flex-col gap-12"
              : "flex flex-col gap-12 overflow-hidden *:shrink!"
          }
        >
          {teach.result ? (
            <PdfTeachResult
              result={teach.result.data}
              message={teach.result.message}
              steps={teach.steps}
              marks={teach.marks}
              readingOf={readingOf}
              onRetry={teach.reset}
            />
          ) : (
            <>
              <PdfTeachStepChips
                steps={teach.steps}
                marks={teach.marks}
                current={teach.current}
                onSelect={teach.setCurrent}
                onRedo={teach.redo}
                disabled={teach.saving || !!teach.question}
              />
              {teach.question ? (
                // O preço clicado pode ter os impostos somados: só a pessoa
                // sabe. A pergunta fica no lugar do pedido do passo, à vista
                // no celular e no desktop, até ser respondida.
                <Alert.Root variant="action" role="status">
                  <Alert.Icon icon={CircleHelp} />
                  <Alert.Content>
                    <Alert.Title>{teach.question.text}</Alert.Title>
                  </Alert.Content>
                  <Alert.Actions className="flex-wrap">
                    <Button.Root
                      appearance="outline"
                      color="neutral"
                      size="sm"
                      onClick={() => teach.answerPrice(false)}
                    >
                      <Button.Title>{teach.question.no}</Button.Title>
                    </Button.Root>
                    <Button.Root
                      appearance="solid"
                      color="amber"
                      size="sm"
                      onClick={() => teach.answerPrice(true)}
                    >
                      <Button.Title>{teach.question.yes}</Button.Title>
                    </Button.Root>
                  </Alert.Actions>
                </Alert.Root>
              ) : (
                <Alert.Root variant="action" role="status">
                  <Alert.Icon
                    icon={currentStep ? MousePointerClick : CircleCheck}
                  />
                  <Alert.Content>
                    <Alert.Title>
                      {teach.checkingPrice
                        ? "Conferindo o preço que você clicou…"
                        : currentStep
                          ? `Passo ${currentIndex + 1} de ${teach.steps.length} · ${currentStep.ask}`
                          : "Tudo marcado. Salve para reler o PDF."}
                    </Alert.Title>
                  </Alert.Content>
                  {/* No desktop o "Não tem neste PDF" fica na lista ao lado. */}
                  {currentStep && (
                    <Alert.Actions className="desktop:hidden">
                      <Button.Root
                        appearance="ghost"
                        color="neutral"
                        size="sm"
                        disabled={teach.saving}
                        onClick={() => teach.skip(currentStep.field)}
                      >
                        <Button.Title>Não tem neste PDF</Button.Title>
                      </Button.Root>
                    </Alert.Actions>
                  )}
                </Alert.Root>
              )}

              {/* Os passos vêm antes do PDF no DOM: no teclado, a lista chega
                  antes das ~80 palavras da página. No desktop, o grid os põe à
                  direita; abaixo dele, ficam os botões de passo lá em cima. */}
              <div className="desktop:grid desktop:grid-cols-[minmax(0,1fr)_320px] desktop:grid-rows-[minmax(0,1fr)] flex min-h-0 flex-1 flex-col gap-16">
                <div
                  ref={stepsRef}
                  className="max-desktop:hidden desktop:col-start-2 desktop:row-start-1 min-h-0 overflow-y-auto overscroll-contain"
                >
                  <PdfTeachSteps
                    steps={teach.steps}
                    marks={teach.marks}
                    current={teach.current}
                    readingOf={readingOf}
                    onSelect={teach.setCurrent}
                    onRedo={teach.redo}
                    onSkip={teach.skip}
                    disabled={teach.saving || !!teach.question}
                  />
                </div>
                {teach.pageError ? (
                  <div className="desktop:col-start-1 desktop:row-start-1">
                    <QueryError
                      title="Não foi possível abrir a página do PDF"
                      description="Tente de novo em instantes."
                      onRetry={teach.retryPage}
                    />
                  </div>
                ) : teach.pageData ? (
                  <PdfPageView
                    page={teach.pageData}
                    steps={teach.steps}
                    marks={teach.marks}
                    isPicking={
                      !!teach.current &&
                      !teach.saving &&
                      !teach.question &&
                      !teach.checkingPrice
                    }
                    pickLabel={currentStep?.label ?? null}
                    candidate={candidate}
                    onPick={teach.pick}
                    onPageChange={teach.setPage}
                  />
                ) : (
                  <div
                    className="desktop:col-start-1 desktop:row-start-1 flex min-h-0 flex-col gap-8"
                    aria-busy
                  >
                    <Loading.Skeleton className="h-[33px] w-[200px]" />
                    <Loading.Skeleton className="h-[56vh] w-full" />
                  </div>
                )}
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          {teach.result ? (
            <Button.Root
              appearance="solid"
              color="amber"
              onClick={() => handleOpenChange(false)}
            >
              <Button.Title>Pronto</Button.Title>
            </Button.Root>
          ) : (
            <>
              <Button.Root
                appearance="outline"
                color="neutral"
                disabled={teach.saving}
                onClick={() => handleOpenChange(false)}
              >
                <Button.Title>Cancelar</Button.Title>
              </Button.Root>
              <Button.Root
                appearance="solid"
                color="amber"
                disabled={!teach.canSave}
                loading={teach.saving}
                onClick={teach.save}
              >
                <Button.Title>Salvar e reler</Button.Title>
              </Button.Root>
            </>
          )}
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  );
}
