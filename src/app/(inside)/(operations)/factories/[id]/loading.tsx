import { FactorySectionSkeleton } from "./_components/FactorySectionSkeleton";

// Renderizado DENTRO da casca da fábrica: só o miolo da seção espera.
export default function Loading() {
  return <FactorySectionSkeleton />;
}
