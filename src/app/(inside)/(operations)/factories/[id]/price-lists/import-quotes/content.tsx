"use client";

import { QueryError } from "@/components/QueryError";

import { useFactoryDetail } from "../../context";
import { ImportFeatureGate } from "../_components/ImportFeatureGate";
import { PriceListImportHeader } from "../_components/PriceListImportHeader";
import { PriceListImportSkeleton } from "../_components/PriceListImportSkeleton";
import { useActivePriceLists } from "../_shared/useActivePriceLists";
import { QuotesImportWizard } from "./_components/QuotesImportWizard";
import { QUOTES_HEADING } from "./heading";
import { useQuoteCatalog } from "./useQuoteCatalog";

export default function QuotesImportContent() {
  const { companyFactory } = useFactoryDetail();
  const lists = useActivePriceLists(companyFactory.id);
  const catalog = useQuoteCatalog(companyFactory.id);

  return (
    <div className="flex flex-col gap-20">
      <PriceListImportHeader {...QUOTES_HEADING} />
      <ImportFeatureGate>
        {lists.isReady && catalog.isReady ? (
          <QuotesImportWizard
            companyFactoryId={companyFactory.id}
            factoryId={companyFactory.factory.id}
            activeLists={lists.activeLists}
            products={catalog.products}
            tierNames={catalog.tierNames}
            derivedTierNames={catalog.derivedTierNames}
          />
        ) : lists.error || catalog.error ? (
          <QueryError
            onRetry={() => Promise.all([lists.refetch(), catalog.refetch()])}
          />
        ) : (
          <PriceListImportSkeleton />
        )}
      </ImportFeatureGate>
    </div>
  );
}
