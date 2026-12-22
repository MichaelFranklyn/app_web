"use client";

import { Grid } from "@/components/Grid";
import { PriceListsTab } from "../_components/PriceListsTab";
import { TiersTab } from "../_components/TiersTab";
import { useFactoryDetail } from "../context";

export default function FactoryPriceListsPage() {
  const { companyFactory } = useFactoryDetail();
  const companyFactoryId = companyFactory.id;

  return (
    // Lado a lado só em tela grande: no notebook, com o menu da fábrica aberto,
    // a tabela não cabia em 7 colunas e escondia o "⋯".
    <Grid.Root
      cols={{ base: 1, "desktop-xl": 12 }}
      gap={16}
      className="items-start"
    >
      <Grid.Item span={{ base: 1, "desktop-xl": 7 }}>
        <PriceListsTab companyFactoryId={companyFactoryId} />
      </Grid.Item>
      <Grid.Item span={{ base: 1, "desktop-xl": 5 }}>
        <TiersTab companyFactoryId={companyFactoryId} />
      </Grid.Item>
    </Grid.Root>
  );
}
