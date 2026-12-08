"use client";

import { Button } from "@/components/Button";
import { Check, Minus } from "lucide-react";

import { PdfTeachField, PdfTeachMarks } from "../../interface";
import { PdfTeachStep } from "../../utils";

interface Props {
  steps: PdfTeachStep[];
  marks: PdfTeachMarks;
  current: PdfTeachField | null;
  onSelect: (field: PdfTeachField) => void;
  onRedo: (field: PdfTeachField) => void;
  disabled: boolean;
}

/**
 * Os passos em uma linha só, para o celular e o tablet: a lista completa ficava
 * embaixo do PDF, fora da vista. Cada botão é um passo — o número e, se já foi
 * respondido, um ✓ (marcado) ou um – (não tem). Tocar num respondido refaz;
 * num aberto, vai para ele.
 */
export function PdfTeachStepChips({
  steps,
  marks,
  current,
  onSelect,
  onRedo,
  disabled,
}: Props) {
  return (
    <ol className="desktop:hidden grid grid-cols-6 gap-8" aria-label="Passos">
      {steps.map((step, index) => {
        const answered = step.field in marks;
        const mark = marks[step.field];
        const isCurrent = current === step.field;
        const state = !answered
          ? isCurrent
            ? "agora"
            : "falta"
          : mark
            ? `marcado: ${mark.word.text}. Toque para refazer`
            : "não tem neste PDF. Toque para refazer";
        return (
          <li key={step.field} className="min-w-0">
            <Button.Root
              appearance={isCurrent ? "tinted" : "outline"}
              color={isCurrent ? "amber" : answered ? "green" : "neutral"}
              size="lg"
              fullWidth
              disabled={disabled}
              aria-current={isCurrent ? "step" : undefined}
              label={`Passo ${index + 1}, ${step.label}: ${state}`}
              onClick={() =>
                answered ? onRedo(step.field) : onSelect(step.field)
              }
            >
              <Button.Title>{index + 1}</Button.Title>
              {answered && <Button.Icon icon={mark ? Check : Minus} />}
            </Button.Root>
          </li>
        );
      })}
    </ol>
  );
}
