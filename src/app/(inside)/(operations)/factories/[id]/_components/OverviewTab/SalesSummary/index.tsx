"use client";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { QueryError } from "@/components/QueryError";
import { Title } from "@/components/Title";
import { useAsyncQuery } from "@/hooks/useAsyncQuery";
import { getBrtTodayIso } from "@/utils/format/date";
import { formatMoney, formatMoneyWhole } from "@/utils/format/masks";
import { ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { FACTORY_ORDER_STATS_QUERY } from "./gql";
import { FactoryOrderStatsResponse } from "./interface";
import { buildLastYearInput } from "./utils";

interface Props {
  /** Id da fábrica (não o do vínculo): é o que o pedido guarda. */
  factoryId: string;
  ordersHref: string;
}

const KPI_COUNT = 4;

/** Quanto esta fábrica vendeu nos últimos 12 meses, e a porta para os pedidos. */
export function SalesSummary({ factoryId, ordersHref }: Props) {
  const variables = useMemo(
    () => ({ input: buildLastYearInput(factoryId, getBrtTodayIso()) }),
    [factoryId]
  );
  const { data, loading, error, refetch } =
    useAsyncQuery<FactoryOrderStatsResponse>(FACTORY_ORDER_STATS_QUERY, {
      variables,
      // Leitura derivada: ninguém invalida este campo ao lançar um pedido.
      revalidate: true,
      skip: false,
    });
  const stats = data?.orderStats;

  const renderKpis = () => {
    if (!stats) {
      return Array.from({ length: KPI_COUNT }, (_, index) => (
        <Card.Kpi.Skeleton key={index} />
      ));
    }
    return [
      <Card.Kpi key="orders">
        <Card.Kpi.Label help="Pedidos confirmados, faturados e entregues desta fábrica. Orçamento e cancelado não entram.">
          Pedidos
        </Card.Kpi.Label>
        <Card.Kpi.Value>{stats.totalOrders}</Card.Kpi.Value>
        <Card.Kpi.Delta>Sem orçamento e cancelado</Card.Kpi.Delta>
      </Card.Kpi>,
      <Card.Kpi key="amount">
        <Card.Kpi.Label help="Soma da mercadoria desses pedidos, sem IPI e sem frete.">
          Valor vendido
        </Card.Kpi.Label>
        <Card.Kpi.Value>
          {formatMoneyWhole(Number(stats.totalAmount))}
        </Card.Kpi.Value>
        <Card.Kpi.Delta>
          Média de {formatMoney(Number(stats.avgTicket))} por pedido
        </Card.Kpi.Delta>
      </Card.Kpi>,
      <Card.Kpi key="invoiced">
        <Card.Kpi.Label help="Quanto desses pedidos a fábrica já faturou (emitiu a nota).">
          Já faturado
        </Card.Kpi.Label>
        <Card.Kpi.Value>
          {formatMoneyWhole(Number(stats.invoicedAmount))}
        </Card.Kpi.Value>
        <Card.Kpi.Delta>
          {stats.invoicedOrders} de {stats.totalOrders} pedidos
        </Card.Kpi.Delta>
      </Card.Kpi>,
      <Card.Kpi key="commission">
        <Card.Kpi.Label help="Comissão da sua empresa nos pedidos já faturados. O dia em que ela é paga depende do prazo da fábrica: veja a tela de Comissões.">
          Comissão do faturado
        </Card.Kpi.Label>
        <Card.Kpi.Value>
          {formatMoneyWhole(Number(stats.commissionAmount ?? 0))}
        </Card.Kpi.Value>
        <Card.Kpi.Delta>Só dos pedidos já faturados</Card.Kpi.Delta>
      </Card.Kpi>,
    ];
  };

  return (
    <section
      aria-labelledby="factory-sales-title"
      className="flex flex-col gap-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-8">
        <Title variant="heading-sm" as="h2" id="factory-sales-title">
          Vendas nos últimos 12 meses
        </Title>
        <Button.Link
          href={ordersHref}
          appearance="ghost"
          color="neutral"
          size="sm"
        >
          <Button.Title>Ver pedidos</Button.Title>
          <Button.Icon icon={ArrowRight} />
        </Button.Link>
      </div>
      {error && !stats ? (
        <QueryError
          title="Não foi possível carregar as vendas"
          onRetry={() => void refetch()}
          retrying={loading}
        />
      ) : (
        <Card.Kpi.Group>{renderKpis()}</Card.Kpi.Group>
      )}
    </section>
  );
}
