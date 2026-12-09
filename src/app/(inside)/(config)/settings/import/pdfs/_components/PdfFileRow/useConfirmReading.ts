"use client";

import { useAsyncAction } from "@/hooks/useAsyncAction";
import { useMutation } from "@apollo/client/react";

import {
  ORDER_PDF_IMPORT_BATCH_QUERY,
  ORDER_PDF_IMPORT_BATCHES_QUERY,
} from "../../gql";
import { CONFIRM_ORDER_PDF_IMPORT_READING_MUTATION } from "./gql";
import { ConfirmPdfReadingData } from "./interface";

/**
 * "Está certo": marca a leitura como conferida (o aviso some) e a fábrica
 * aprende onde ficam os campos lidos. O PDF volta pela lista do lote.
 */
export function useConfirmReading(batchId: string, fileId: string) {
  const [confirm] = useMutation<ConfirmPdfReadingData>(
    CONFIRM_ORDER_PDF_IMPORT_READING_MUTATION,
    {
      refetchQueries: [
        ORDER_PDF_IMPORT_BATCH_QUERY,
        ORDER_PDF_IMPORT_BATCHES_QUERY,
      ],
      awaitRefetchQueries: true,
    }
  );
  const { execute, isLoading } = useAsyncAction();

  const run = () =>
    execute(
      async () => {
        const res = await confirm({ variables: { batchId, fileId } });
        const payload = res.data?.confirmOrderPdfImportReading;
        if (!payload?.status)
          throw new Error(
            payload?.message ?? "Não foi possível confirmar a leitura."
          );
        return payload.message;
      },
      { successMessage: (message) => message }
    );

  return { confirm: run, isConfirming: isLoading };
}
