"use client";

import { Loading } from "@/components/Loading";
import { PageContent } from "@/components/PageContent";
import { PanelHeader } from "@/components/PanelHeader";
import { Factory } from "lucide-react";
import { FactorySectionSkeleton } from "../FactorySectionSkeleton";
import { useFactorySection } from "../useFactorySection";

/**
 * A fábrica carregando pela primeira vez: a trilha com o título e o miolo da
 * seção, nas mesmas medidas da tela pronta. O menu é do layout, que já o desenha.
 */
export function FactoryDetailSkeleton() {
  const { section } = useFactorySection();

  return (
    <PageContent>
      <div className="flex flex-col gap-8">
        <Loading.Skeleton text="body-sm" className="w-48" />
        <PanelHeader.Root>
          <PanelHeader.Top>
            <PanelHeader.Left>
              <PanelHeader.HeadingSkeleton icon={section?.icon ?? Factory} />
              <Loading.Skeleton text="body-sm" className="w-64" />
            </PanelHeader.Left>
          </PanelHeader.Top>
        </PanelHeader.Root>
      </div>
      <FactorySectionSkeleton />
    </PageContent>
  );
}
