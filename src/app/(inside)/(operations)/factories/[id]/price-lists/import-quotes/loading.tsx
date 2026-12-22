import { PriceListImportHeader } from "../_components/PriceListImportHeader";
import { PriceListImportSkeleton } from "../_components/PriceListImportSkeleton";
import { QUOTES_HEADING } from "./heading";

export default function Loading() {
  return (
    <div className="flex flex-col gap-20">
      <PriceListImportHeader {...QUOTES_HEADING} />
      <PriceListImportSkeleton />
    </div>
  );
}
