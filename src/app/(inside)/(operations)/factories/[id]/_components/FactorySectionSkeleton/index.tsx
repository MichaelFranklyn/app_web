import { Card } from "@/components/Card";
import { Loading } from "@/components/Loading";

const ROW_COUNT = 6;

/** O miolo de uma seção carregando: menu, trilha e título já estão na tela. */
export function FactorySectionSkeleton() {
  return (
    <Card.Root>
      <Card.Body className="flex flex-col gap-16">
        {Array.from({ length: ROW_COUNT }).map((_, index) => (
          <Loading.Skeleton key={index} text="body" className="w-full" />
        ))}
      </Card.Body>
    </Card.Root>
  );
}
