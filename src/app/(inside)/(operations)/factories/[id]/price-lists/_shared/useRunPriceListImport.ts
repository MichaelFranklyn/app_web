import { useApolloClient, useMutation } from "@apollo/client/react";

import { useToast } from "@/components/Toast";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { useInvalidateQueriesClient } from "@/hooks/useInvalidateQueries";
import {
  PRICE_ITEM_CACHE_FIELDS,
  PRICE_TIER_CACHE_FIELDS,
  PRODUCT_CACHE_FIELDS,
} from "@/utils/cacheFields";

import {
  PRICE_LIST_IMPORT_QUERY,
  START_PRICE_LIST_IMPORT_MUTATION,
} from "./gql";
import { humanizeImportError, waitForImportJob } from "./importJob";
import {
  ImportPriceListResult,
  PriceListImportResponse,
  StartPriceListImportResponse,
} from "./interface";

/**
 * Põe a importação na fila, acompanha até terminar e atualiza a tela. É o
 * mesmo caminho para a planilha da fábrica e para os orçamentos.
 */
export function useRunPriceListImport() {
  const { toast } = useToast();
  const client = useApolloClient();
  const [startImport] = useMutation<StartPriceListImportResponse>(
    START_PRICE_LIST_IMPORT_MUTATION
  );
  const { execute, isLoading } = useAsyncAction();
  const invalidateClient = useInvalidateQueriesClient();

  const runImport = async (
    input: object,
    onImported: (result: ImportPriceListResult) => void
  ) => {
    await execute(
      async () => {
        try {
          const res = await startImport({ variables: { input } });
          const started = res.data?.startFactoryPriceListImport;
          if (!started?.status || !started.data) {
            throw new Error(started?.message ?? "Erro ao importar tabela");
          }
          const importId = started.data.id;
          // A importação roda no backend; a tela só pergunta se terminou.
          return await waitForImportJob(async () => {
            const { data } = await client.query<PriceListImportResponse>({
              query: PRICE_LIST_IMPORT_QUERY,
              variables: { id: importId },
              fetchPolicy: "network-only",
            });
            const job = data?.priceListImport;
            if (!job?.status || !job.data) {
              throw new Error(
                job?.message ?? "Erro ao acompanhar a importação"
              );
            }
            return job.data;
          });
        } catch (error) {
          throw humanizeImportError(error);
        }
      },
      {
        onSuccess: ({ data: result, message }) => {
          onImported(result);
          // A importação também cria níveis comerciais e produtos — sem isso,
          // as abas Níveis e Produtos continuam mostrando o cache antigo. E os
          // preços importados são lidos também pela ficha do produto.
          invalidateClient([
            ...PRICE_ITEM_CACHE_FIELDS,
            ...PRODUCT_CACHE_FIELDS,
            ...PRICE_TIER_CACHE_FIELDS,
          ]);
          toast({
            variant: result.failed > 0 ? "warning" : "success",
            title:
              result.failed > 0 ? "Importação parcial" : "Tabela importada",
            description: message,
          });
        },
      }
    );
  };

  return { runImport, isImporting: isLoading };
}
