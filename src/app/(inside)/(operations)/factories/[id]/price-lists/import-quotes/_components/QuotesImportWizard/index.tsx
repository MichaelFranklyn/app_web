"use client";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Stepper } from "@/components/Stepper";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

import { LeaveImportModal } from "../../../_components/LeaveImportModal";
import { PriceListImportResult } from "../../../_components/PriceListImportResult";
import { StepQuotes } from "./StepQuotes";
import { StepReview } from "./StepReview";
import { StepTarget } from "./StepTarget";
import {
  QuotesImportWizardProps,
  TARGET_STEP,
  useQuotesImportWizard,
} from "./useQuotesImportWizard";

export function QuotesImportWizard(props: QuotesImportWizardProps) {
  const {
    step,
    goTo,
    stepValid,
    isImporting,
    outcome,
    isDirty,
    handleImport,
    quotesStep,
    reviewStep,
    targetStep,
  } = useQuotesImportWizard(props);
  const leave = useLeaveGuard(isDirty);

  return (
    <Card.Root>
      <Card.Body className="flex flex-col gap-24">
        <Stepper.Root current={step} onChange={goTo}>
          <Stepper.Item label="Orçamentos">
            <StepQuotes {...quotesStep} />
          </Stepper.Item>
          <Stepper.Item label="Conferência">
            <StepReview {...reviewStep} />
          </Stepper.Item>
          <Stepper.Item label="Tabela">
            <StepTarget {...targetStep} />
          </Stepper.Item>
          <Stepper.Item label="Resultado">
            {outcome && <PriceListImportResult {...outcome} />}
          </Stepper.Item>
        </Stepper.Root>

        <div className="flex flex-wrap justify-end gap-8">
          {outcome ? (
            <Button.Root
              type="button"
              appearance="solid"
              color="amber"
              size="md"
              onClick={() =>
                leave.navigate(
                  `/factories/${props.companyFactoryId}/price-lists`
                )
              }
            >
              <Button.Title>Voltar às tabelas</Button.Title>
            </Button.Root>
          ) : (
            <>
              {/* Separado de Voltar/Próximo: sai do assistente, não muda de passo. */}
              <div className="mr-auto">
                <Button.Root
                  type="button"
                  appearance="ghost"
                  color="neutral"
                  size="md"
                  disabled={isImporting}
                  onClick={() =>
                    leave.navigate(
                      `/factories/${props.companyFactoryId}/price-lists`
                    )
                  }
                >
                  <Button.Title>Cancelar</Button.Title>
                </Button.Root>
              </div>
              {step > 0 && (
                <Button.Root
                  type="button"
                  appearance="ghost"
                  color="neutral"
                  size="md"
                  disabled={isImporting}
                  onClick={() => goTo(step - 1)}
                >
                  <Button.Title>Voltar</Button.Title>
                </Button.Root>
              )}
              {step < TARGET_STEP ? (
                <Button.Root
                  type="button"
                  appearance="solid"
                  color="amber"
                  size="md"
                  disabled={!stepValid[step]}
                  onClick={() => goTo(step + 1)}
                >
                  <Button.Title>Próximo</Button.Title>
                </Button.Root>
              ) : (
                <Button.Root
                  type="button"
                  appearance="solid"
                  color="amber"
                  size="md"
                  loading={isImporting}
                  disabled={!stepValid[TARGET_STEP]}
                  onClick={handleImport}
                >
                  <Button.Title>Importar preços</Button.Title>
                </Button.Root>
              )}
            </>
          )}
        </div>
      </Card.Body>

      <LeaveImportModal
        description="Os preços ainda não foram importados. Se sair agora, você terá que enviar os orçamentos de novo."
        open={leave.isAsking}
        onLeave={leave.confirmLeave}
        onStay={leave.stay}
      />
    </Card.Root>
  );
}
