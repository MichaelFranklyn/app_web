"use client";

import { canDeleteOrder } from "@/app/(inside)/_shared/orderStatus";
import { Avatar } from "@/components/Avatar";
import { Badge } from "@/components/Badges";
import { EmptyState } from "@/components/EmptyState";
import { Filters } from "@/components/Filters";
import { QueryError } from "@/components/QueryError";
import { HelpTooltip } from "@/components/HelpTooltip";
import { Table } from "@/components/Table";
import { Title } from "@/components/Title";
import { Loading } from "@/components/Loading";
import { Pagination } from "@/components/Pagination";
import { useOptimisticList } from "@/hooks/useOptimisticList";
import {
  orderStatusLabel,
  orderStatusTone,
} from "@/app/(inside)/_shared/orderStatus";
import { formatDateDMY, formatMoney } from "@/utils/format/masks";
import { Receipt } from "lucide-react";
import { FACTORY_ORDER_COLUMN_HELP } from "../../../help";
import { UPDATE_ORDER_FROM_FACTORY_MUTATION } from "../../../../_components/EditOrderModal";
import { NewOrderButton } from "../../../../_components/NewOrderButton";
import { OrderRowActions } from "./OrderRowActions";
import { OrdersMoreMenu } from "./OrdersMoreMenu";
import { FactoryOrder } from "./gql";
import { useFactoryOrdersTable } from "./useFactoryOrdersTable";
import { formatOrderNumber } from "@/utils/orderNumber";
import { visibleCommission } from "@/utils/commission";
import { plural } from "@/utils/format/plural";

interface Props {
  factoryId: string;
}

export function OrdersTab({ factoryId }: Props) {
  // Página, ordem e filtros resolvidos no BANCO — ver `useFactoryOrdersTable`.
  const table = useFactoryOrdersTable(factoryId);

  const optimistic = useOptimisticList<FactoryOrder>({
    initialData: table.displayedData,
  });
  const orders = optimistic.items;
  const { loading, error, refetch } = table;
  const isNarrowed = Object.values(table.inputValues).some(Boolean);

  return (
    <Table.Root sort={table.sort} data-tour="factory-orders-table">
      <Table.CardHead>
        <Table.CardHead.Title>
          Pedidos desta fábrica
          <HelpTooltip
            label="Como funcionam os pedidos aqui?"
            content={
              <div className="flex flex-col gap-2">
                <Title variant="label" weight="semibold">
                  Pedidos da fábrica
                </Title>
                <Title variant="body-sm">
                  Todos os pedidos já registrados para esta fábrica. A comissão
                  é calculada pelas condições comerciais do vínculo (percentual
                  e base de cálculo da tela Visão geral).
                </Title>
                <Title variant="body-sm" color="muted">
                  Clique numa linha para abrir o pedido completo. Os preços do
                  pedido ficam congelados no momento da venda — mudar a tabela
                  de preço depois não altera pedidos já feitos.
                </Title>
              </div>
            }
          />
        </Table.CardHead.Title>
        <Table.CardHead.Actions data-tour="factory-orders-actions">
          <Filters
            resultCount={table.totalItems}
            resultLoading={loading}
            fields={table.filterFields}
            values={table.inputValues}
            onChange={table.setFilters}
          />
          <OrdersMoreMenu
            factoryId={factoryId}
            onChanged={() => refetch()}
            onAddOptimistic={optimistic.addOptimistic}
          />
          <NewOrderButton from={{ factoryId }} />
        </Table.CardHead.Actions>
      </Table.CardHead>

      {/* Abaixo do desktop cada linha vira cartão, em vez de a tabela rolar de lado. */}
      {/* `@container`: a largura que sobra depende do menu principal (aberto ou
          recolhido), e não só da janela. */}
      <div className="@container">
        <Table.Table cards>
          <Table.Header>
            <Table.Row>
              {/* Os `sortKey` são nomes de COLUNA no backend, não campos do
                JSON: quem ordena é o banco, sobre a fábrica inteira. Cliente e
                vendedor ordenam pelo nome exibido, resolvido na tabela vizinha. */}
              <Table.Head title={FACTORY_ORDER_COLUMN_HELP.code}>
                Pedido
              </Table.Head>
              <Table.Head
                sortKey="client_name"
                title={FACTORY_ORDER_COLUMN_HELP.client}
              >
                Cliente
              </Table.Head>
              <Table.Head
                sortKey="seller_name"
                title={FACTORY_ORDER_COLUMN_HELP.seller}
                className="desktop:@max-[980px]:hidden"
              >
                Vendedor
              </Table.Head>
              <Table.Head
                sortKey="order_date"
                sortFirst="desc"
                title={FACTORY_ORDER_COLUMN_HELP.date}
              >
                Data
              </Table.Head>
              <Table.Head
                sortKey="total_amount"
                sortFirst="desc"
                align="right"
                title={FACTORY_ORDER_COLUMN_HELP.amount}
              >
                Valor
              </Table.Head>
              <Table.Head
                sortKey="commission_amount"
                sortFirst="desc"
                align="right"
                title={FACTORY_ORDER_COLUMN_HELP.commission}
              >
                Comissão
              </Table.Head>
              <Table.Head
                sortKey="status"
                title={FACTORY_ORDER_COLUMN_HELP.status}
              >
                Status
              </Table.Head>
              <Table.Head
                className="text-right"
                title={FACTORY_ORDER_COLUMN_HELP.actions}
              >
                Ações
              </Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {loading && orders.length === 0 ? (
              <Table.Skeleton columns={8} rows={5} />
            ) : error && orders.length === 0 ? (
              <Table.Row>
                <Table.Cell colSpan={8}>
                  <QueryError flat onRetry={() => refetch()} />
                </Table.Cell>
              </Table.Row>
            ) : orders.length === 0 ? (
              <Table.Row>
                <Table.Cell colSpan={8}>
                  <EmptyState.Root flat>
                    <EmptyState.Icon>
                      <Receipt />
                    </EmptyState.Icon>
                    <EmptyState.Title>
                      Nenhum pedido encontrado
                    </EmptyState.Title>
                    <EmptyState.Description>
                      {isNarrowed
                        ? "Ajuste os filtros para encontrar o pedido."
                        : 'Use "Novo pedido" para registrar o primeiro pedido desta fábrica.'}
                    </EmptyState.Description>
                  </EmptyState.Root>
                </Table.Cell>
              </Table.Row>
            ) : (
              orders.map((o) => {
                const clientName =
                  o.client?.nomeFantasia ?? o.client?.razaoSocial ?? "—";
                const sellerInitials = (o.seller?.name ?? "?")
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <Table.Row key={o.id} href={`/orders/${o.id}`}>
                    {/* No cartão o número vai no título ("#499 · Cliente"). */}
                    <Table.Cell label="Pedido" card="hidden">
                      <Badge.Root color="subtle" appearance="tinted">
                        <Badge.Text>{formatOrderNumber(o.number)}</Badge.Text>
                      </Badge.Root>
                    </Table.Cell>
                    {/* No notebook quem cede é o nome, em duas linhas, e não o
                      "⋯". Mais estreito ainda, quem vendeu desce para cá. */}
                    <Table.Cell
                      card="title"
                      variant="strong"
                      wrap
                      className="desktop:min-w-[130px]"
                    >
                      <Table.CellText
                        variant="inherit"
                        className="desktop:hidden"
                      >
                        {`${formatOrderNumber(o.number)} · `}
                      </Table.CellText>
                      {clientName}
                      <Table.CellText
                        variant="dim"
                        className="desktop:@max-[980px]:block hidden"
                      >
                        {o.seller?.name ?? "—"}
                      </Table.CellText>
                    </Table.Cell>
                    <Table.Cell
                      label="Vendedor"
                      flex
                      className="desktop:@max-[980px]:hidden"
                    >
                      <Avatar
                        size="sm"
                        color="neutral"
                        initials={sellerInitials}
                        className="desktop:max-desktop-xl:hidden"
                      />
                      <Table.CellText
                        variant="dim"
                        wrap
                        className="desktop:min-w-0"
                      >
                        {o.seller?.name ?? "—"}
                        {/* No cartão a data vem na linha do vendedor. */}
                        <Table.CellText
                          variant="inherit"
                          className="desktop:hidden"
                        >
                          {` · ${formatDateDMY(o.orderDate)}`}
                        </Table.CellText>
                      </Table.CellText>
                    </Table.Cell>
                    <Table.Cell label="Data" variant="dim" cardHidden>
                      {formatDateDMY(o.orderDate)}
                    </Table.Cell>
                    <Table.Cell
                      card="amount"
                      label="Valor"
                      variant="strong"
                      align="right"
                    >
                      {formatMoney(o.totalAmount)}
                    </Table.Cell>
                    {/* No cartão a comissão fecha a linha das ações. */}
                    <Table.Cell
                      label="Comissão"
                      variant="dim"
                      align="right"
                      card="aside"
                    >
                      {formatMoney(visibleCommission(o))}
                    </Table.Cell>
                    {/* No cartão a situação encosta no valor ("Valor: R$ x
                      [Faturado]"), logo abaixo do título. */}
                    <Table.Cell card="status">
                      {/* Vocabulário compartilhado: o mapa local desta pasta não
                        conhece INVOICED, e pedido faturado aparecia com a
                        palavra crua, em inglês, na cor de "sem situação". */}
                      <Badge.Root
                        color={orderStatusTone(o.status)}
                        appearance="tinted"
                      >
                        <Badge.Text>{orderStatusLabel(o.status)}</Badge.Text>
                      </Badge.Root>
                    </Table.Cell>
                    <Table.Cell card="actions">
                      <OrderRowActions
                        orderId={o.id}
                        orderCode={formatOrderNumber(o.number)}
                        edit={{
                          orderId: o.id,
                          initialNotes: o.notes,
                          mutation: UPDATE_ORDER_FROM_FACTORY_MUTATION,
                          invalidateKeys: ["orders"],
                        }}
                        remove={
                          canDeleteOrder(o.status)
                            ? {
                                orderId: o.id,
                                orderCode: formatOrderNumber(o.number),
                                onRemoveOptimistic: optimistic.removeOptimistic,
                                onCommit: optimistic.commit,
                                onRollback: optimistic.rollback,
                              }
                            : undefined
                        }
                      />
                    </Table.Cell>
                  </Table.Row>
                );
              })
            )}
          </Table.Body>
        </Table.Table>
      </div>

      {/* Faltava: a tela mostrava 50 pedidos e nada dizia que havia mais. */}
      <Table.Footer>
        <Table.Footer.Info>
          {loading && orders.length > 0 && (
            <Loading.Spinner size="sm" className="mr-6 inline-block" />
          )}
          {table.totalItems > 0
            ? `${plural(table.totalItems, "pedido", "pedidos")} · página ${table.currentPage} de ${table.totalPages}`
            : "Nenhum pedido encontrado"}
        </Table.Footer.Info>

        <Pagination.Smart
          currentPage={table.currentPage}
          totalPages={table.totalPages}
          onPageChange={table.setCurrentPage}
        />
      </Table.Footer>
    </Table.Root>
  );
}
