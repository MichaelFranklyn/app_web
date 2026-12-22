"use client";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Stepper } from "@/components/Stepper";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

import { LeaveImportModal } from "../../../_components/LeaveImportModal";
import { StepDetails } from "./StepDetails";
import { StepPrices } from "./StepPrices";
import { StepProduct } from "./StepProduct";
import { StepReading } from "./StepReading";
import { PriceListImportResult } from "../../../_components/PriceListImportResult";
import { StepSheet } from "./StepSheet";
import { StepTaxes } from "./StepTaxes";
import {
  PriceListImportWizardProps,
  useImportPriceListWizard,
} from "./useImportPriceListWizard";

export function PriceListImportWizard(props: PriceListImportWizardProps) {
  const {
    step,
    setStep,
    stepValid,
    isLoading,
    result,
    isDirty,
    handleImport,
    template,
    sheetStep,
    readingStep,
    productStep,
    pricesStep,
    taxesStep,
    detailsStep,
    resultStep,
  } = useImportPriceListWizard(props);
  const leave = useLeaveGuard(isDirty);

  return (
    <Card.Root>
      <Card.Body className="flex flex-col gap-24">
        {/* Depois de importado (result), a navegação trava no Resultado. */}
        <Stepper.Root
          current={step}
          onChange={(index) => {
            if (!result && !isLoading && index < 6) setStep(index);
          }}
        >
          <Stepper.Item label="Planilha">
            <StepSheet {...sheetStep} />
          </Stepper.Item>

          <Stepper.Item label="Leitura">
            {readingStep && <StepReading {...readingStep} />}
          </Stepper.Item>

          <Stepper.Item label="Produto">
            {productStep && <StepProduct {...productStep} />}
          </Stepper.Item>

          <Stepper.Item label="Preços">
            {pricesStep && <StepPrices {...pricesStep} />}
          </Stepper.Item>

          <Stepper.Item label="Impostos">
            {taxesStep && <StepTaxes {...taxesStep} />}
          </Stepper.Item>

          <Stepper.Item label="Tabela">
            <StepDetails {...detailsStep} />
          </Stepper.Item>

          <Stepper.Item label="Resultado">
            {resultStep && <PriceListImportResult {...resultStep} />}
          </Stepper.Item>
        </Stepper.Root>

        <div className="flex flex-wrap justify-end gap-8">
          {result ? (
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
                  disabled={isLoading}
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
                  disabled={isLoading}
                  onClick={() => setStep((s) => s - 1)}
                >
                  <Button.Title>Voltar</Button.Title>
                </Button.Root>
              )}
              {/* Com produto e preços definidos, guardar o modelo não depende do
                  nome nem das datas da tabela. */}
              {/* Só no fim, com tudo conferido: antes disso é um botão a mais. */}
              {step === 5 && template.canSaveTemplateNow && (
                <Button.Root
                  type="button"
                  appearance="ghost"
                  color="neutral"
                  size="md"
                  loading={isLoading}
                  onClick={template.handleSaveTemplate}
                >
                  <Button.Title>
                    {template.activeTemplate
                      ? "Atualizar modelo"
                      : "Salvar como modelo"}
                  </Button.Title>
                </Button.Root>
              )}
              {step < 5 ? (
                <Button.Root
                  type="button"
                  appearance="solid"
                  color="amber"
                  size="md"
                  disabled={!stepValid[step]}
                  onClick={() => setStep((s) => s + 1)}
                >
                  <Button.Title>Próximo</Button.Title>
                </Button.Root>
              ) : (
                <Button.Root
                  type="button"
                  appearance="solid"
                  color="amber"
                  size="md"
                  loading={isLoading}
                  disabled={!stepValid[5]}
                  onClick={handleImport}
                >
                  <Button.Title>Importar tabela</Button.Title>
                </Button.Root>
              )}
            </>
          )}
        </div>
      </Card.Body>

      <LeaveImportModal
        description="A tabela ainda não foi importada. Se sair agora, você terá que enviar a planilha de novo."
        open={leave.isAsking}
        onLeave={leave.confirmLeave}
        onStay={leave.stay}
      />
    </Card.Root>
  );
}
