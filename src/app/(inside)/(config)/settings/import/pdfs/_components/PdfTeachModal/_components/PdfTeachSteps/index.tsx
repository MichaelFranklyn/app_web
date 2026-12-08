"use client";

import { Button } from "@/components/Button";
import { ICON_SIZE } from "@/components/Icon";
import { RowList } from "@/components/RowList";
import { SelectableRow } from "@/components/SelectableRow";
import { Title } from "@/components/Title";
import {
  CircleCheck,
  Circle,
  CircleSlash,
  MousePointerClick,
  RotateCcw,
} from "lucide-react";

import { PdfTeachField, PdfTeachMarks, PdfTeachReading } from "../../interface";
import { PdfTeachStep } from "../../utils";

/** Campos de coluna: marcados no 1º item, valem para todos. */
const COLUMN_FIELDS: PdfTeachField[] = [
  "ITEM_QUANTITY",
  "ITEM_PRICE",
  "ITEM_GROSS_PRICE",
];

interface Props {
  steps: PdfTeachStep[];
  marks: PdfTeachMarks;
  current: PdfTeachField | null;
  readingOf: (field: PdfTeachField) => PdfTeachReading;
  onSelect: (field: PdfTeachField) => void;
  onRedo: (field: PdfTeachField) => void;
  onSkip: (field: PdfTeachField) => void;
  disabled: boolean;
}

/**
 * Os campos, um por linha: o que a leitura tem hoje, o que a pessoa
 * marcou ("Você marcou: …") e como desfazer. A linha do passo atual fica marcada;
 * as outras sem resposta abrem com um toque.
 */
export function PdfTeachSteps({
  steps,
  marks,
  current,
  readingOf,
  onSelect,
  onRedo,
  onSkip,
  disabled,
}: Props) {
  return (
    <RowList.Root framed ordered>
      {steps.map((step, index) => {
        const mark = marks[step.field];
        const answered = step.field in marks;
        const isCurrent = current === step.field;
        const reading = readingOf(step.field);
        const Icon = !answered ? Circle : mark ? CircleCheck : CircleSlash;
        return (
          <RowList.Item key={step.field}>
            <SelectableRow
              selected={isCurrent}
              className="gap-4"
              aria-current={isCurrent ? "step" : undefined}
            >
              <div className="flex items-start gap-8">
                <Icon
                  size={ICON_SIZE.lg}
                  aria-hidden
                  className={
                    mark
                      ? "mt-2 shrink-0 text-(--color-status-success)"
                      : "mt-2 shrink-0 text-(--color-text-muted)"
                  }
                />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Title variant="body" weight="semibold">
                    {index + 1}. {step.label}
                  </Title>
                  {mark ? (
                    <Title variant="body-sm" color="green" weight="semibold">
                      Você marcou: {mark.word.text}
                      {COLUMN_FIELDS.includes(step.field) &&
                        " (vale para todos os itens)"}
                    </Title>
                  ) : answered ? (
                    <Title variant="body-sm" color="muted">
                      Não tem neste PDF
                    </Title>
                  ) : (
                    <Title
                      variant="body-sm"
                      color={reading.isSuspect ? "warning" : "muted"}
                    >
                      {reading.value
                        ? `O sistema leu: ${reading.value}`
                        : (reading.missing ?? "O sistema não achou")}
                    </Title>
                  )}
                  {isCurrent && !answered && (
                    <Title variant="body-sm" color="blue" weight="semibold">
                      Agora clique no valor certo dentro do PDF
                    </Title>
                  )}
                  {isCurrent && !answered && step.hint && (
                    <Title variant="body-sm" color="muted">
                      {step.hint}
                    </Title>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-8 pl-[28px]">
                {answered ? (
                  <Button.Root
                    appearance="ghost"
                    color="neutral"
                    size="sm"
                    noPadding
                    disabled={disabled}
                    onClick={() => onRedo(step.field)}
                  >
                    <Button.Icon icon={RotateCcw} />
                    <Button.Title>Refazer</Button.Title>
                  </Button.Root>
                ) : isCurrent ? (
                  <Button.Root
                    appearance="ghost"
                    color="neutral"
                    size="sm"
                    noPadding
                    disabled={disabled}
                    onClick={() => onSkip(step.field)}
                  >
                    <Button.Title>Não tem neste PDF</Button.Title>
                  </Button.Root>
                ) : (
                  <Button.Root
                    appearance="outline"
                    color="neutral"
                    size="sm"
                    disabled={disabled}
                    onClick={() => onSelect(step.field)}
                  >
                    <Button.Icon icon={MousePointerClick} />
                    <Button.Title>Marcar no PDF</Button.Title>
                  </Button.Root>
                )}
              </div>
            </SelectableRow>
          </RowList.Item>
        );
      })}
    </RowList.Root>
  );
}
