"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useState } from "react";

import { useAsyncAction } from "@/hooks/useAsyncAction";
import { plural } from "@/utils/format/plural";

import {
  HISTORY_IMPORT_BATCHES_QUERY,
  IMPORT_ORDER_HISTORY_MUTATION,
} from "./gql";
import {
  HistoryResult,
  HistoryRowInput,
  ImportOrderHistoryResponse,
  QuantityUnit,
  RowProblem,
} from "./interface";
import {
  chunkByOrder,
  HISTORY_BATCHES_ANCHOR,
  ImportStoppedError,
  mergeResults,
} from "./utils";

interface RunInput {
  rows: HistoryRowInput[];
  problems: RowProblem[];
  quantityUnit: QuantityUnit;
  createMissingClients: boolean;
  createMissingProducts: boolean;
  /** Libera a fábrica ao vendedor do pedido que ainda não a atende. */
  grantSellerAccess?: boolean;
}

/**
 * Manda a planilha ao servidor em lotes, primeiro como prévia (nada é gravado)
 * e depois de verdade. O resultado dos lotes é somado num resumo só; os
 * problemas vistos já na tela (data ilegível, fábrica sem par) entram junto.
 */
export function useHistoryRun() {
  const [mutate] = useMutation<ImportOrderHistoryResponse>(
    IMPORT_ORDER_HISTORY_MUTATION
  );
  const client = useApolloClient();
  const { execute, isLoading } = useAsyncAction();
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [preview, setPreview] = useState<HistoryResult | null>(null);
  const [imported, setImported] = useState<HistoryResult | null>(null);
  const [localProblems, setLocalProblems] = useState<RowProblem[]>([]);

  const run = async (
    {
      rows,
      quantityUnit,
      createMissingClients,
      createMissingProducts,
      grantSellerAccess = false,
    }: RunInput,
    dryRun: boolean
  ) => {
    const chunks = chunkByOrder(rows);
    const results: HistoryResult[] = [];
    // Os pedaços da mesma planilha formam UM lote: o servidor devolve o id no
    // primeiro e ele vai junto nos seguintes, para desfazer tudo de uma vez.
    let batchId: string | null = null;
    const runChunk = async (chunk: HistoryRowInput[]) => {
      const res = await mutate({
        variables: {
          input: {
            rows: chunk,
            quantityUnit,
            createMissingClients,
            createMissingProducts,
            grantSellerAccess,
            dryRun,
            ...(batchId ? { batchId } : {}),
          },
        },
      });
      const payload = res.data?.importOrderHistory;
      if (!payload?.status || !payload.data) {
        throw new Error(
          payload?.message ?? "Não foi possível importar o histórico."
        );
      }
      return payload.data;
    };
    setProgress({ done: 0, total: chunks.length });
    for (const [index, chunk] of chunks.entries()) {
      try {
        const data = await runChunk(chunk);
        batchId ??= data.batchId ?? null;
        results.push(data);
      } catch (error) {
        if (dryRun) throw error;
        // Cada parte grava inteira ou nada: as anteriores a esta já entraram.
        throw new ImportStoppedError(
          error instanceof Error ? error.message : "",
          results.length,
          chunks.length,
          mergeResults(results).ordersCreated
        );
      }
      setProgress({ done: index + 1, total: chunks.length });
    }
    return { ...mergeResults(results), batchId };
  };

  const check = (input: RunInput) =>
    execute(() => run(input, true), {
      errorMessage: "Não foi possível conferir a planilha.",
      onSuccess: (result) => {
        setLocalProblems(input.problems);
        setPreview(result);
      },
    });

  const confirm = (input: RunInput) =>
    execute(
      async () => {
        try {
          return await run(input, false);
        } catch (error) {
          if (!(error instanceof ImportStoppedError) || !error.isPartial)
            throw error;
          // Parada no meio, o lote aparece em "Importações feitas" já com o
          // Desfazer: a tela vai até ele, que é onde a mensagem manda ir.
          await client
            .refetchQueries({ include: [HISTORY_IMPORT_BATCHES_QUERY] })
            .catch(() => undefined);
          document
            .getElementById(HISTORY_BATCHES_ANCHOR)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
          throw error;
        } finally {
          void client.refetchQueries({
            include: [HISTORY_IMPORT_BATCHES_QUERY],
          });
        }
      },
      {
        successMessage: (result) =>
          `${plural(result.ordersCreated, "pedido importado", "pedidos importados")}.`,
        onSuccess: setImported,
      }
    );

  return {
    check,
    confirm,
    running: isLoading,
    progress,
    preview,
    imported,
    localProblems,
    resetPreview: () => setPreview(null),
    /** Volta ao começo: some a prévia e o resultado da última importação. */
    reset: () => {
      setPreview(null);
      setImported(null);
    },
  };
}
