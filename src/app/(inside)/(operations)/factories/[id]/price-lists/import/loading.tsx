import { PriceListImportHeader } from "../_components/PriceListImportHeader";
import { PriceListImportSkeleton } from "../_components/PriceListImportSkeleton";
import { IMPORT_HEADING } from "./heading";

export default function PriceListImportLoading() {
  return (
    <div className="flex flex-col gap-20">
      <PriceListImportHeader {...IMPORT_HEADING} />
      <PriceListImportSkeleton />
    </div>
  );
}
