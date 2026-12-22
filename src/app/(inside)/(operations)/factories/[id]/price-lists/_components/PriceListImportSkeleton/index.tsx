import { Card } from "@/components/Card";
import { Loading } from "@/components/Loading";

export function PriceListImportSkeleton() {
  return (
    <Card.Root>
      <Card.Body className="flex flex-col gap-24">
        <Loading.Skeleton className="h-[36px] w-full" />
        <Loading.Skeleton className="h-[160px] w-full" />
      </Card.Body>
    </Card.Root>
  );
}
