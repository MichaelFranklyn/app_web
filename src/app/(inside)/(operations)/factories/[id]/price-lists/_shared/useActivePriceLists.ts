import { useCompleteList } from "@/hooks/useCompleteList";
import { useMemo, useState } from "react";

import {
  FACTORY_PRICE_LISTS_QUERY,
  FactoryPriceListsData,
} from "../../_components/PriceListsTab/gql";

const getConnection = (d: FactoryPriceListsData) => d.factory_price_lists;

/** Tabelas que estão valendo na fábrica: a importação pergunta se substitui. */
export function useActivePriceLists(companyFactoryId: string) {
  const listInput = useMemo(
    () => ({
      filters: [
        {
          field: "company_factory_id",
          operator: "eq",
          value: companyFactoryId,
        },
      ],
    }),
    [companyFactoryId]
  );

  const { data, error, refetch } = useCompleteList<FactoryPriceListsData>(
    FACTORY_PRICE_LISTS_QUERY,
    listInput,
    getConnection,
    { skip: !companyFactoryId, fetchPolicy: "cache-and-network" }
  );

  // Importar invalida esta lista. Sem a trava, a rebusca desmontaria o
  // assistente e levaria embora a tela de resultado.
  const [isReady, setIsReady] = useState(false);
  if (data && !isReady) setIsReady(true);

  const activeLists = useMemo(
    () =>
      (data?.factory_price_lists?.edges ?? [])
        .map((edge) => edge.node)
        .filter((priceList) => priceList.isActive)
        .map(({ id, name, region }) => ({ id, name, region })),
    [data]
  );

  return { activeLists, isReady, error, refetch };
}
