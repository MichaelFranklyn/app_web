"use client";

import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { ICON_SIZE } from "@/components/Icon";
import { Title } from "@/components/Title";
import { plural } from "@/utils/format/plural";
import {
  CircleAlert,
  CircleCheck,
  CircleSlash,
  Info,
  RotateCcw,
} from "lucide-react";

import {
  PdfTeachField,
  PdfTeachMarks,
  PdfTeachReading,
  PdfTeachResult as Result,
} from "../../interface";
import { PdfTeachStep } from "../../utils";

interface Props {
  result: Result;
  message: string;
  steps: PdfTeachStep[];
  /** O que a pessoa marcou: `null` é "Não tem neste PDF". */
  marks: PdfTeachMarks;
  /** A leitura do PDF já relido. */
  readingOf: (field: PdfTeachField) => PdfTeachReading;
  onRetry: () => void;
}

/**
 * Depois de salvar: o que se aprendeu (a frase do servidor) e como o PDF ficou
 * relido, campo a campo. O que ainda parece errado fica em destaque, com o
 * caminho de volta aos cliques ao lado.
 */
export function PdfTeachResult({
  result,
  message,
  steps,
  marks,
  readingOf,
  onRetry,
}: Props) {
  const learnedAny = result.learned.length > 0;
  const readings = steps.map((step) => ({
    step,
    reading: readingOf(step.field),
    // Dito "Não tem neste PDF" e a leitura também não achou: é o esperado.
    isAbsent: marks[step.field] === null && !readingOf(step.field).value,
  }));
  const stillWrong = readings.some(
    ({ reading, isAbsent }) => reading.isSuspect && !isAbsent
  );

  return (
    <div className="flex flex-col gap-16">
      <Alert.Root variant={learnedAny ? "success" : "warning"}>
        <Alert.Icon icon={learnedAny ? CircleCheck : Info} />
        <Alert.Content>
          <Alert.Description>{message}</Alert.Description>
        </Alert.Content>
      </Alert.Root>

      <div className="flex flex-col gap-8">
        <Title variant="micro" color="muted">
          Como este PDF ficou
        </Title>
        <ul className="flex flex-col gap-8">
          {readings.map(({ step, reading, isAbsent }) => (
            <li key={step.field} className="flex items-start gap-8">
              {isAbsent ? (
                <CircleSlash
                  size={ICON_SIZE.lg}
                  aria-hidden
                  className="mt-2 shrink-0 text-(--color-text-muted)"
                />
              ) : reading.isSuspect ? (
                <CircleAlert
                  size={ICON_SIZE.lg}
                  aria-hidden
                  className="mt-2 shrink-0 text-(--color-status-warning)"
                />
              ) : (
                <CircleCheck
                  size={ICON_SIZE.lg}
                  aria-hidden
                  className="mt-2 shrink-0 text-(--color-status-success)"
                />
              )}
              <Title variant="body">
                <Emphasis>{step.label}:</Emphasis>{" "}
                {isAbsent
                  ? "não tem neste PDF"
                  : (reading.value ?? "não achamos")}
              </Title>
            </li>
          ))}
        </ul>
      </div>

      {/* Os outros PDFs do lote são relidos sozinhos: a pessoa precisa saber
          que vale conferir cada um de novo na lista. */}
      {result.rereadFiles > 0 && (
        <Alert.Root variant="info" role="status">
          <Alert.Icon icon={RotateCcw} />
          <Alert.Content>
            <Alert.Title>
              Relendo {plural(result.rereadFiles, "outro PDF", "outros PDFs")}{" "}
              deste lote
            </Alert.Title>
            <Alert.Description>
              Eles são lidos de novo com o que você mostrou. Ao fechar, confira
              cada um na lista.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      {stillWrong && (
        <div className="flex flex-wrap items-center gap-8">
          <Title variant="body-sm" color="muted">
            Algo ainda não ficou certo?
          </Title>
          <Button.Root
            appearance="outline"
            color="neutral"
            size="sm"
            onClick={onRetry}
          >
            <Button.Icon icon={RotateCcw} />
            <Button.Title>Mostrar de novo</Button.Title>
          </Button.Root>
        </div>
      )}
    </div>
  );
}
