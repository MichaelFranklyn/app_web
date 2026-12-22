"use client";

import { QueryError } from "@/components/QueryError";

import { useFactoryDetail } from "../../context";
import { ImportFeatureGate } from "../_components/ImportFeatureGate";
import { PriceListImportHeader } from "../_components/PriceListImportHeader";
import { PriceListImportSkeleton } from "../_components/PriceListImportSkeleton";
import { PriceListImportWizard } from "./_components/PriceListImportWizard";
import { useActivePriceLists } from "../_shared/useActivePriceLists";
import { IMPORT_HEADING } from "./heading";

export default function PriceListImportContent() {
  const { companyFactory } = useFactoryDetail();
  const { activeLists, isReady, error, refetch } = useActivePriceLists(
    companyFactory.id
  );

  return (
    <div className="flex flex-col gap-20">
      <PriceListImportHeader {...IMPORT_HEADING} />
      <ImportFeatureGate>
        {isReady ? (
          <PriceListImportWizard
            companyFactoryId={companyFactory.id}
            factoryId={companyFactory.factory.id}
            activeLists={activeLists}
          />
        ) : error ? (
          <QueryError onRetry={() => refetch()} />
        ) : (
          <PriceListImportSkeleton />
        )}
      </ImportFeatureGate>
    </div>
  );
}
