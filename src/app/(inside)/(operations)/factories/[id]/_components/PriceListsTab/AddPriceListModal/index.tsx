"use client";

import { Button } from "@/components/Button";
import {
  FormBuilder,
  FormBuilderRef,
  FormStepSchema,
} from "@/components/FormBuilder";
import { Modal } from "@/components/Modal";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { toIsoDate } from "@/utils/format/date";
import { useInvalidateQueriesClient } from "@/hooks/useInvalidateQueries";
import { PRICE_LIST_CACHE_FIELDS } from "@/utils/cacheFields";
import { useMutation } from "@apollo/client/react";
import { ArrowLeft, Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { FactoryPriceListNode } from "../gql";
import { CREATE_FACTORY_PRICE_LIST_MUTATION } from "./gql";
import { NewPriceListChoice } from "./NewPriceListChoice";

interface CreatePriceListResponse {
  createFactoryPriceList: {
    __typename?: "FactoryPriceListTypeDataResponse";
    status: boolean;
    message: string;
    data: FactoryPriceListNode | null;
  };
}

interface Props {
  companyFactoryId: string;
  onAdded: () => void;
  onAddOptimistic: (priceList: FactoryPriceListNode) => void;
  /** Leva à importação da planilha. Ausente sem o recurso BULK_IMPORT. Quem
   *  chama abre o modal de importar depois que este fecha (modal sobre modal
   *  é proibido). */
  onChooseImport?: () => void;
  /** Leva à montagem por orçamentos. Ausente sem o recurso BULK_IMPORT. */
  onChooseQuotes?: () => void;
  /** Leva ao clone. Ausente com menos de 2 tabelas. */
  onChooseClone?: () => void;
}

/** null = ainda escolhendo de onde vêm os preços; "manual" = o formulário. */
type Mode = null | "manual";

export function AddPriceListModal({
  companyFactoryId,
  onAdded,
  onAddOptimistic,
  onChooseImport,
  onChooseQuotes,
  onChooseClone,
}: Props) {
  const [open, setOpen] = useState(false);
  // Sem importar nem clonar, a única ida é o formulário: pula a pergunta.
  const hasChoice = Boolean(onChooseImport || onChooseQuotes || onChooseClone);
  const [mode, setMode] = useState<Mode>(null);
  const showForm = !hasChoice || mode === "manual";
  const formRef = useRef<FormBuilderRef>(null);
  const [createPriceList] = useMutation<CreatePriceListResponse>(
    CREATE_FACTORY_PRICE_LIST_MUTATION
  );
  const { execute, isLoading } = useAsyncAction();
  const invalidateClient = useInvalidateQueriesClient();

  const steps: FormStepSchema[] = useMemo(
    () => [
      {
        id: "priceList",
        sections: [
          {
            id: "fields",
            fields: [
              {
                name: "name",
                type: "text",
                label: "Nome da tabela",
                required: true,
                placeholder: "Ex: Tabela 2026",
              },
              {
                name: "region",
                type: "text",
                label: "Região",
                required: false,
                placeholder: "Ex: NORDESTE, ICMS 7% — vazio = geral",
                hint: "Tabelas de regiões diferentes podem ficar ativas ao mesmo tempo.",
              },
              {
                name: "validFrom",
                type: "date",
                label: "Vigência início",
                required: true,
                placeholder: "dd/mm/aaaa",
              },
              {
                name: "validUntil",
                type: "date",
                label: "Vigência fim",
                placeholder: "Sem data final",
                required: false,
              },
            ],
          },
        ],
      },
    ],
    []
  );

  const handleClose = (v: boolean) => {
    setOpen(v);
    if (!v) {
      formRef.current?.resetForm();
      setMode(null);
    }
  };

  // Fecha este antes de o outro abrir: um modal por vez.
  const goTo = (next?: () => void) =>
    next
      ? () => {
          handleClose(false);
          next();
        }
      : undefined;

  const handleSubmit = async (data: Record<string, unknown>) => {
    const validUntil = toIsoDate(data.validUntil);
    const name = String(data.name ?? "").trim();
    const region = String(data.region ?? "").trim();
    const validFrom = toIsoDate(data.validFrom);
    await execute(
      async () => {
        const res = await createPriceList({
          variables: {
            input: {
              companyFactoryId,
              name,
              region,
              validFrom,
              validUntil: validUntil || null,
            },
          },
        });
        if (
          !res.data?.createFactoryPriceList?.status ||
          !res.data.createFactoryPriceList.data
        ) {
          throw new Error(
            res.data?.createFactoryPriceList?.message ??
              "Erro ao criar tabela de preços"
          );
        }
        return res.data.createFactoryPriceList.data;
      },
      {
        successMessage: "Tabela de preços criada com sucesso",
        onSuccess: async (created) => {
          handleClose(false);
          onAddOptimistic(created);
          onAdded();
          // A ficha do produto lista os preços de todas as tabelas.
          await invalidateClient(PRICE_LIST_CACHE_FIELDS);
        },
      }
    );
  };

  return (
    <Modal.Root open={open} onOpenChange={handleClose}>
      <Modal.Trigger asChild>
        <Button.Root
          appearance="solid"
          color="amber"
          size="sm"
          title="Nova tabela"
        >
          <Button.Icon icon={Plus} />
          <Button.Title>Nova tabela</Button.Title>
        </Button.Root>
      </Modal.Trigger>

      <Modal.Content size={showForm ? "md" : "3xl"}>
        <Modal.Header
          title="Nova tabela de preços"
          description={
            showForm
              ? "Dê um nome e a vigência. Os preços você lança depois, produto por produto."
              : "De onde vêm os preços desta tabela?"
          }
        />
        {showForm ? (
          <>
            <Modal.Body>
              <FormBuilder
                ref={formRef}
                steps={steps}
                onSubmit={handleSubmit}
                loading={isLoading}
                unstyled
              />
            </Modal.Body>
            <Modal.Footer>
              {hasChoice ? (
                <Button.Root
                  type="button"
                  appearance="ghost"
                  color="neutral"
                  size="md"
                  disabled={isLoading}
                  onClick={() => setMode(null)}
                >
                  <Button.Icon icon={ArrowLeft} />
                  <Button.Title>Voltar</Button.Title>
                </Button.Root>
              ) : (
                <Modal.Close asChild>
                  <Button.Root
                    type="button"
                    appearance="ghost"
                    color="neutral"
                    size="md"
                    disabled={isLoading}
                  >
                    <Button.Title>Cancelar</Button.Title>
                  </Button.Root>
                </Modal.Close>
              )}
              <Button.Root
                type="button"
                appearance="solid"
                color="amber"
                size="md"
                loading={isLoading}
                onClick={() => formRef.current?.submitForm()}
              >
                <Button.Title>Criar tabela</Button.Title>
              </Button.Root>
            </Modal.Footer>
          </>
        ) : (
          <>
            <Modal.Body>
              <NewPriceListChoice
                onImport={goTo(onChooseImport)}
                onQuotes={goTo(onChooseQuotes)}
                onManual={() => setMode("manual")}
                onClone={goTo(onChooseClone)}
              />
            </Modal.Body>
            <Modal.Footer>
              <Modal.Close asChild>
                <Button.Root
                  type="button"
                  appearance="ghost"
                  color="neutral"
                  size="md"
                >
                  <Button.Title>Cancelar</Button.Title>
                </Button.Root>
              </Modal.Close>
            </Modal.Footer>
          </>
        )}
      </Modal.Content>
    </Modal.Root>
  );
}
