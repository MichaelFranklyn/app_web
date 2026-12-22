"use client";

import { Grid } from "@/components/Grid";
import { CompanyFactoryDetail } from "../../interface";
import { CommissionCard } from "./CommissionCard";
import { ContractCard } from "./ContractCard";
import { OrderRulesCard } from "./OrderRulesCard";
import { SalesSummary } from "./SalesSummary";
import { SpecialConditionsCard } from "./SpecialConditionsCard";

interface Props {
  companyFactory: CompanyFactoryDetail;
}

/**
 * A visão geral responde, de cima para baixo: quanto esta fábrica vende, quanto
 * ela paga de comissão, o que ela exige no pedido e até quando vale o contrato.
 */
export function OverviewTab({ companyFactory }: Props) {
  const note = companyFactory.specialConditions?.note;

  return (
    <div className="flex flex-col gap-24">
      <SalesSummary
        factoryId={companyFactory.factory.id}
        ordersHref={`/factories/${companyFactory.id}/orders`}
      />
      <Grid.Root cols={{ base: 1, desktop: 2 }} gap={16}>
        <Grid.Item>
          <CommissionCard companyFactory={companyFactory} />
        </Grid.Item>
        <Grid.Item>
          <OrderRulesCard companyFactory={companyFactory} />
        </Grid.Item>
        <Grid.Item>
          <ContractCard companyFactory={companyFactory} />
        </Grid.Item>
        {typeof note === "string" && note.trim() && (
          <Grid.Item>
            <SpecialConditionsCard note={note} />
          </Grid.Item>
        )}
      </Grid.Root>
    </div>
  );
}
