import { SubNavLayout } from "@/components/SubNavLayout";
import { requireAdminPage } from "@/utils/auth/roleGuard";
import { ReactNode, Suspense } from "react";
import { FactoryDetailContent } from "./_components/FactoryDetailContent";
import { FactoryDetailSkeleton } from "./_components/FactoryDetailSkeleton";
import { FactorySectionNav } from "./_components/FactorySectionNav";

export default async function FactoryDetailLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  // O detalhe da fábrica é só para gestão — vendedor é redirecionado para a
  // lista antes de qualquer query SSR @is_admin (que voltaria "Acesso negado").
  await requireAdminPage("/factories");

  const { id } = await params;

  // O menu fica fora do Suspense: lê só o endereço, então aparece de imediato
  // e não pisca enquanto os dados da fábrica carregam.
  return (
    <SubNavLayout nav={<FactorySectionNav />}>
      <Suspense fallback={<FactoryDetailSkeleton />}>
        <FactoryDetailContent id={id}>{children}</FactoryDetailContent>
      </Suspense>
    </SubNavLayout>
  );
}
