"use client";

import { useCompleteList } from "@/hooks/useCompleteList";
import { useQuery } from "@apollo/client/react";
import { useMemo, useState } from "react";

import {
  buildPriceTiersVariables,
  PRICE_TIERS_QUERY,
  PriceTiersData,
} from "../../_components/TiersTab/gql";
import { CatalogProduct } from "./_components/QuotesImportWizard/interface";
import { QUOTE_PRODUCTS_QUERY } from "./gql";
import { QuoteProductNode, QuoteProductsData } from "./interface";

const getConnection = (data: QuoteProductsData) => data.quote_products;

/** Produtos e níveis já cadastrados na fábrica: a referência dos orçamentos. */
export function useQuoteCatalog(companyFactoryId: string) {
  const productsInput = useMemo(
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
  const products = useCompleteList<QuoteProductsData, QuoteProductNode>(
    QUOTE_PRODUCTS_QUERY,
    productsInput,
    getConnection,
    { fetchPolicy: "cache-and-network" }
  );
  const tiers = useQuery<PriceTiersData>(PRICE_TIERS_QUERY, {
    variables: buildPriceTiersVariables(companyFactoryId),
  });

  // Importar invalida produtos e níveis. Sem a trava, a rebusca desmontaria o
  // assistente e levaria embora a tela de resultado.
  const [isReady, setIsReady] = useState(false);
  if (products.data && products.isComplete && tiers.data && !isReady) {
    setIsReady(true);
  }

  const catalog = useMemo<CatalogProduct[]>(
    () =>
      (products.data?.quote_products?.edges ?? []).flatMap(({ node }) =>
        node.sku
          ? [
              {
                id: node.id,
                sku: node.sku,
                name: node.name,
                unitPerPack: Number(node.unitPerPack) || 1,
              },
            ]
          : []
      ),
    [products.data]
  );

  const { tierNames, derivedTierNames } = useMemo(() => {
    const nodes = (tiers.data?.price_tiers?.edges ?? []).map((e) => e.node);
    return {
      tierNames: nodes.filter((t) => !t.baseTierId).map((t) => t.name),
      derivedTierNames: nodes.filter((t) => t.baseTierId).map((t) => t.name),
    };
  }, [tiers.data]);

  return {
    products: catalog,
    tierNames,
    derivedTierNames,
    isReady,
    error: products.error ?? tiers.error,
    refetch: () => Promise.all([products.refetch(), tiers.refetch()]),
  };
}
