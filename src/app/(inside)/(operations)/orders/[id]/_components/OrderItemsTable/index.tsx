"use client";

import { Badge } from "@/components/Badges";
import { Title } from "@/components/Title";
import { EmptyState } from "@/components/EmptyState";
import { QueryError } from "@/components/QueryError";
import { Filters, FilterField } from "@/components/Filters";
import { Table } from "@/components/Table";
import { useInvalidateQueriesClient } from "@/hooks/useInvalidateQueries";
import { useLocalTable, LocalField } from "@/hooks/useLocalTable";
import { useOptimisticList } from "@/hooks/useOptimisticList";
import { formatMoney, formatNumber } from "@/utils/format/masks";
import { useQuery } from "@apollo/client/react";
import { Package, SearchX, Zap } from "lucide-react";
import { useMemo } from "react";
import { ITEM_COLUMN_HELP } from "../../../help";
import { OrderItem, OrderItemsResponse } from "../../interface";
import {
  byCreatedAtAsc,
  matchesProductSearch,
  taxRatesLabel,
} from "../../utils";
import { AddOrderItemModal } from "./AddOrderItemModal";
import { OrderItemRowActions } from "./OrderItemRowActions";
import { ImportOrderModal } from "./ImportOrderModal";
import { FeatureGate } from "@/components/FeatureGate";
import {
  ORDER_CACHE_FIELDS,
  ORDER_ITEM_EVIDENCE_CACHE_FIELDS,
} from "@/utils/cacheFields";
import { plural } from "@/utils/format/plural";
import { ORDER_ITEMS_QUERY } from "./gql";

/**
 * Colunas ordenáveis. Todo valor de dinheiro/quantidade chega como STRING do
 * backend (Numeric), então o `Number` não é enfeite: sem ele "1000" viria antes
 * de "300", que é a comparação de texto dígito a dígito.
 */
const ITEM_COLUMNS = {
  product: (item: OrderItem) => item.product?.name,
  tier: (item: OrderItem) => item.tier?.name,
  // O que a célula mostra é `quantity`; ordenar por `unitsTotal` faria a
  // coluna reordenar por um número que não está na tela.
  units: (item: OrderItem) => Number(item.quantity),
  unitPrice: (item: OrderItem) => Number(item.unitPrice),
  unitPriceWithTax: (item: OrderItem) => Number(item.unitPriceWithTax),
  discount: (item: OrderItem) => Number(item.discount),
  ipiRate: (item: OrderItem) => Number(item.ipiRate),
  taxAmount: (item: OrderItem) => Number(item.taxAmount),
  subtotal: (item: OrderItem) => Number(item.subtotal),
};

const ITEM_FIELDS: Record<string, LocalField<OrderItem>> = {
  // Casa por trecho do código (SKU) OU do nome, sem acento.
  search: {
    type: "text",
    match: (item, value) => matchesProductSearch(item.product, value),
  },
  tierId: { type: "select", match: (item, value) => item.tier?.id === value },
};

// A partir de quantos itens a busca aparece — abaixo disso a lista cabe na tela
// (mesma ordem de grandeza do maxHeight da tabela) e o campo só polui o cabeçalho.
const SEARCH_THRESHOLD = 8;
/** A partir de quantos itens o cartão do celular oferece "Ordenar por". */
const CARD_SORT_MIN_ITEMS = 6;

interface Props {
  orderId: string;
  factoryId: string | null;
  /** Cliente do pedido: define o nível acordado que sugere o preço do item. */
  clientId?: string | null;
  /** Fábrica cobra IPI no pedido: exibe a alíquota por item e o IPI nos totais. */
  ipiInOrder?: boolean;
  /**
   * Por que os itens não mudam mais (faturado, entregue, cancelado) — `null`
   * enquanto ainda podem mudar. A frase vai no cabeçalho da própria tabela:
   * acima dela empurrava a caixa de itens para baixo do resumo financeiro e
   * as duas ficavam desalinhadas (pedido do usuário, 02/12/2026).
   */
  lockReason?: string | null;
  /** Atualiza o detalhe do pedido (totais) após mudanças nos itens. */
  onOrderChanged?: () => void;
}

export function OrderItemsTable({
  orderId,
  factoryId,
  clientId,
  ipiInOrder = false,
  lockReason = null,
  onOrderChanged,
}: Props) {
  const isLocked = lockReason !== null;
  const invalidateClient = useInvalidateQueriesClient();
  const { data, loading, error, refetch } = useQuery<OrderItemsResponse>(
    ORDER_ITEMS_QUERY,
    { variables: { orderId } }
  );

  const serverItems = useMemo(
    () => data?.orderItems?.edges?.map((e) => e.node) ?? [],
    [data]
  );

  const { items, addOptimistic, updateOptimistic, removeOptimistic, rollback } =
    useOptimisticList<OrderItem>({ initialData: serverItems });

  // Produto, Tabela, Qtd, Preço sem imposto, Preço com imposto, Desconto,
  // Imposto, Subtotal, Ações — mais Alíq. IPI nas fábricas com IPI no pedido.
  const columns = (ipiInOrder ? 10 : 9) - (isLocked ? 1 : 0);

  // Ordem de criação, do mais antigo para o mais novo. A importação grava um
  // item por vez (commit por linha), então o created_at cresce na ordem da
  // planilha — a tabela mostra os itens na MESMA ordem do arquivo enviado.
  // Itens adicionados à mão depois entram no fim da lista. Esta continua sendo
  // a ordem BASE: ordenar por uma coluna a substitui, e o 3º clique a devolve.
  const displayedItems = useMemo(
    () => [...items].sort(byCreatedAtAsc),
    [items]
  );

  const table = useLocalTable<OrderItem>({
    items: displayedItems,
    columns: ITEM_COLUMNS,
    fields: ITEM_FIELDS,
  });
  const filteredItems = table.displayedData;

  const tierOptions = useMemo(
    () =>
      [
        ...new Map(
          items
            .filter((item) => item.tier)
            .map((item) => [item.tier!.id, item.tier!.name])
        ).entries(),
      ]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    [items]
  );

  const filterFields = useMemo<FilterField[]>(
    () => [
      {
        type: "text",
        key: "search",
        label: "Produto",
        placeholder: "Código ou nome do produto",
      },
      {
        type: "select",
        key: "tierId",
        label: "Tabela",
        placeholder: "Todas as tabelas",
        options: tierOptions,
        // Um pedido de tabela única não tem o que escolher aqui.
        hidden: tierOptions.length < 2,
      },
    ],
    [tierOptions]
  );

  const showSearch = items.length > SEARCH_THRESHOLD;

  // O mesmo produto não entra duas vezes no pedido.
  const existingProductIds = useMemo(
    () =>
      items.map((item) => item.product?.id).filter((id): id is string => !!id),
    [items]
  );

  // Nível do último item adicionado (o mais novo = o último da lista ordenada):
  // o próximo item abre nele, como o wizard mantém o nível entre itens. Itens
  // com preço manual não têm nível, então procuramos do fim para o início.
  const lastTierId = useMemo(() => {
    for (let i = displayedItems.length - 1; i >= 0; i--) {
      const tierId = displayedItems[i].tier?.id;
      if (tierId) return tierId;
    }
    return null;
  }, [displayedItems]);

  const handleRefetch = (itemEntrou = false) => {
    refetch();
    onOrderChanged?.();
    // Invalida os KPIs (query client-side) para que /orders mostre os novos
    // totais ao voltar para a listagem. Item que ENTRA no pedido vale mais:
    // `createOrderItem`/`importOrderItems` concluem a visita pendente daquele
    // cliente no backend (ver `visit_evidence.py`), e a ficha dele — aba
    // Visitas, "última visita" do vínculo e score — é toda cache-first.
    void invalidateClient(
      itemEntrou ? ORDER_ITEM_EVIDENCE_CACHE_FIELDS : ORDER_CACHE_FIELDS
    );
  };

  /** Item adicionado à mão ou importado: também é prova da visita. */
  const handleItemAdded = () => handleRefetch(true);

  return (
    <Table.Root sort={table.sort}>
      <Table.CardHead>
        <Table.CardHead.Title>Itens do pedido</Table.CardHead.Title>
        {/* Explica por que os botões de item sumiram: botão ausente sem
            explicação parece defeito. Texto cinza, não alerta — é o caso comum
            de todo pedido faturado, não um problema. */}
        {lockReason && (
          <Table.CardHead.Description>
            Itens não podem mais ser alterados. {lockReason}
          </Table.CardHead.Description>
        )}
        <Table.CardHead.Actions>
          {showSearch && (
            <Filters
              fields={filterFields}
              values={table.inputValues}
              onChange={table.setFilters}
              onTextChange={table.setFilter}
              resultCount={filteredItems.length}
              resultLoading={loading && items.length === 0}
            />
          )}
          {/* Contagem é informação, não estado nem ação: texto, não selo. */}
          <Title variant="caption" color="muted" className="whitespace-nowrap">
            {plural(items.length, "item", "itens")}
          </Title>
          {!isLocked && (
            <>
              {/* Importação em massa é recurso de plano. */}
              <FeatureGate feature="BULK_IMPORT">
                <ImportOrderModal
                  orderId={orderId}
                  ipiInOrder={ipiInOrder}
                  onImported={handleItemAdded}
                />
              </FeatureGate>
              <AddOrderItemModal
                orderId={orderId}
                factoryId={factoryId}
                clientId={clientId}
                ipiInOrder={ipiInOrder}
                existingProductIds={existingProductIds}
                lastTierId={lastTierId}
                onAdded={addOptimistic}
                onRefetch={handleItemAdded}
              />
            </>
          )}
        </Table.CardHead.Actions>
      </Table.CardHead>

      {/* "Ordenar por" no celular só a partir de 6 itens: com menos, a
          lista cabe inteira na tela e a faixa de chips pesava mais que ela. */}
      <Table.Table
        maxHeight={520}
        cards
        cardSort={items.length >= CARD_SORT_MIN_ITEMS}
      >
        <Table.Header>
          <Table.Row>
            {/* O que cada coluna significa vai no `title` do cabeçalho: ele é
                um `<button>` de ordenação, e um "?" dentro dele seria botão
                aninhado. "Preço sem imposto" e "Preço com imposto" são a dupla
                que mais confunde — a tabela da fábrica traz um, o cliente paga
                o outro. */}
            <Table.Head sortKey="product" title={ITEM_COLUMN_HELP.product}>
              Produto
            </Table.Head>
            <Table.Head sortKey="tier" title={ITEM_COLUMN_HELP.tier}>
              Tabela
            </Table.Head>
            <Table.Head
              sortKey="units"
              sortFirst="desc"
              align="right"
              title={ITEM_COLUMN_HELP.units}
            >
              Qtd (unidades)
            </Table.Head>
            <Table.Head
              sortKey="unitPrice"
              sortFirst="desc"
              align="right"
              title={ITEM_COLUMN_HELP.unitPrice}
            >
              Preço sem imposto
            </Table.Head>
            <Table.Head
              sortKey="unitPriceWithTax"
              sortFirst="desc"
              align="right"
              title={ITEM_COLUMN_HELP.unitPriceWithTax}
            >
              Preço com imposto
            </Table.Head>
            <Table.Head
              sortKey="discount"
              sortFirst="desc"
              align="right"
              title={ITEM_COLUMN_HELP.discount}
            >
              Desconto
            </Table.Head>
            {ipiInOrder && (
              <Table.Head
                sortKey="ipiRate"
                sortFirst="desc"
                align="right"
                title={ITEM_COLUMN_HELP.ipiRate}
              >
                Alíq. IPI
              </Table.Head>
            )}
            <Table.Head
              sortKey="taxAmount"
              sortFirst="desc"
              align="right"
              title={ITEM_COLUMN_HELP.tax}
            >
              Imposto
            </Table.Head>
            <Table.Head
              sortKey="subtotal"
              sortFirst="desc"
              align="right"
              title={ITEM_COLUMN_HELP.subtotal}
            >
              Subtotal{ipiInOrder ? " (sem IPI)" : ""}
            </Table.Head>
            {!isLocked && (
              <Table.Head
                className="text-right"
                title={ITEM_COLUMN_HELP.actions}
              >
                Ações
              </Table.Head>
            )}
          </Table.Row>
        </Table.Header>

        <Table.Body>
          {loading && items.length === 0 ? (
            <Table.Skeleton columns={columns} rows={5} />
          ) : error && items.length === 0 ? (
            /* Antes do vazio, e de propósito: "Pedido sem itens" é uma
               afirmação sobre o PEDIDO, e a query que falhou não sabe nada
               sobre ele. Esta tela tem botão de faturar ao lado — quem lesse o
               vazio concluiria que o pedido está zerado. */
            <Table.Row>
              <Table.Cell colSpan={columns}>
                <QueryError
                  flat
                  onRetry={() => refetch()}
                  retrying={loading}
                  title="Não foi possível carregar os itens"
                  description="Houve um problema ao buscar os itens deste pedido. Nada foi perdido — tente novamente."
                />
              </Table.Cell>
            </Table.Row>
          ) : items.length === 0 ? (
            <Table.Row>
              <Table.Cell colSpan={columns}>
                <EmptyState.Root flat>
                  <EmptyState.Icon>
                    <Package />
                  </EmptyState.Icon>
                  <EmptyState.Title>Pedido sem itens</EmptyState.Title>
                  <EmptyState.Description>
                    {isLocked
                      ? "Este pedido não tem produtos."
                      : 'Use "Adicionar item" para incluir produtos neste pedido.'}
                  </EmptyState.Description>
                </EmptyState.Root>
              </Table.Cell>
            </Table.Row>
          ) : filteredItems.length === 0 ? (
            <Table.Row>
              <Table.Cell colSpan={columns}>
                <EmptyState.Root flat>
                  <EmptyState.Icon>
                    <SearchX />
                  </EmptyState.Icon>
                  <EmptyState.Title>Nenhum item encontrado</EmptyState.Title>
                  <EmptyState.Description>
                    Nenhum item deste pedido casa com os filtros aplicados.
                  </EmptyState.Description>
                </EmptyState.Root>
              </Table.Cell>
            </Table.Row>
          ) : (
            filteredItems.map((item) => (
              <Table.Row key={item.id} className="group">
                {/* No cartão (celular/tablet): produto, subtotal, quantidade e
                    preço pago à vista. Preço sem imposto, IPI e imposto ficam
                    de fora — o subtotal mostrado já soma o imposto, e a
                    composição está no "Editar" do item. */}
                <Table.Cell card="title">
                  <div className="flex flex-col items-start gap-2">
                    <Table.CellText variant="strong">
                      {item.product?.name ?? "—"}
                    </Table.CellText>
                    {item.product?.sku && (
                      <Table.CellText variant="dim2">
                        Código {item.product.sku}
                      </Table.CellText>
                    )}
                    {item.isPromo && (
                      <Badge.Root color="orange" appearance="tinted" size="xs">
                        <Badge.Icon>
                          <Zap />
                        </Badge.Icon>
                        <Badge.Text>Promoção</Badge.Text>
                      </Badge.Root>
                    )}
                  </div>
                </Table.Cell>
                <Table.Cell variant="dim" label="Tabela">
                  {item.tier?.name ?? "—"}
                </Table.Cell>
                <Table.Cell variant="strong" align="right" label="Qtd">
                  {formatNumber(Number(item.quantity))}
                </Table.Cell>
                <Table.Cell variant="dim" align="right" card="hidden">
                  {formatMoney(item.unitPrice)}
                </Table.Cell>
                <Table.Cell
                  variant="strong"
                  align="right"
                  label="Preço com imposto"
                >
                  {formatMoney(item.unitPriceWithTax)}
                </Table.Cell>
                {/* Desconto só entra no cartão quando existe: um "—" rotulado
                    seria uma linha a mais para não dizer nada. Na tabela, sem
                    desconto é "—" e não "Não informado": o desconto não é dado
                    que falta, é zero — e a frase repetida em toda linha virava
                    uma coluna de texto cinza (crítica de 23/11/2026). */}
                <Table.Cell
                  variant="dim"
                  align="right"
                  label="Desconto"
                  emptyText="—"
                  card={parseFloat(item.discount) > 0 ? undefined : "hidden"}
                >
                  {parseFloat(item.discount) > 0
                    ? formatMoney(item.discount)
                    : "—"}
                </Table.Cell>
                {ipiInOrder && (
                  <Table.Cell variant="dim" align="right" card="hidden">
                    {parseFloat(item.ipiRate) > 0 ? (
                      <div className="flex flex-col">
                        <Table.CellText variant="strong">
                          {formatNumber(Number(item.ipiRate))}%
                        </Table.CellText>
                        <Table.CellText variant="dim2">
                          {formatMoney(item.ipiAmount)}
                        </Table.CellText>
                      </div>
                    ) : (
                      "—"
                    )}
                  </Table.Cell>
                )}
                <Table.Cell variant="dim" align="right" card="hidden">
                  {parseFloat(item.taxAmount) > 0 ? (
                    <div className="flex flex-col">
                      <Table.CellText variant="strong">
                        {taxRatesLabel(item.product?.taxes, formatNumber)}
                      </Table.CellText>
                      <Table.CellText variant="dim2">
                        {formatMoney(item.taxAmount)}
                      </Table.CellText>
                    </div>
                  ) : (
                    "—"
                  )}
                </Table.Cell>
                <Table.Cell
                  variant="strong"
                  align="right"
                  card="amount"
                  label="Subtotal"
                >
                  {formatMoney(Number(item.subtotal) + Number(item.taxAmount))}
                </Table.Cell>
                {!isLocked && (
                  <Table.Cell card="actions">
                    <OrderItemRowActions
                      edit={{
                        item,
                        orderId,
                        clientId,
                        factoryId,
                        ipiInOrder,
                        onOptimisticUpdate: updateOptimistic,
                        onRollback: rollback,
                        onRefetch: handleRefetch,
                      }}
                      remove={{
                        item,
                        onOptimisticRemove: removeOptimistic,
                        onRollback: rollback,
                        onRefetch: handleRefetch,
                      }}
                    />
                  </Table.Cell>
                )}
              </Table.Row>
            ))
          )}
        </Table.Body>
      </Table.Table>
    </Table.Root>
  );
}
