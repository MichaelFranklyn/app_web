"use client";

import { Badge } from "@/components/Badges";
import { Button } from "@/components/Button";
import { Title } from "@/components/Title";
import { EmptyState } from "@/components/EmptyState";
import { Filters } from "@/components/Filters";
import { Loading } from "@/components/Loading";
import { Pagination } from "@/components/Pagination";
import { ScheduleVisitModal } from "@/components/ScheduleVisitModal";
import { CLIENT_VISIT_COLUMN_HELP } from "../../help";
import { Table } from "@/components/Table";
import { useOptimisticList } from "@/hooks/useOptimisticList";
import { useQuery } from "@apollo/client/react";
import { CalendarCheck, CalendarPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { useClientRoute } from "../context";
import { CLIENT_VISITS_QUERY } from "../gql";
import { ClientVisit, ClientVisitsQueryResponse } from "../interface";
import {
  VISIT_OUTCOME_COLOR,
  VISIT_OUTCOME_LABEL,
  VISIT_STATUS_COLOR,
  VISIT_STATUS_LABEL,
} from "../utils";
import { clientDisplayName } from "@/utils/client";
import { factoryName } from "@/utils/company";
import { formatDate } from "@/utils/format/date";
import { VisitsSkeleton } from "./_components/VisitsSkeleton";
import { VisitRowActions } from "./_components/VisitRowActions";
import { useVisitsTable } from "./useVisitsTable";

const ITEMS_PER_PAGE = 10;

/**
 * Teto de visitas trazidas de uma vez.
 *
 * O histórico é de UM cliente, então cabe: mesmo um cliente visitado toda semana
 * há dois anos fica na casa da centena. Trazer tudo é o que permite ordenar por
 * Data e por Vendedor — os dois valores vêm do DIA da agenda, tabela vizinha, e
 * o `ORDER BY` do listador genérico não a alcança. Paginando no servidor, essas
 * duas colunas simplesmente não ordenariam.
 */
const MAX_VISITS = 200;

const FACTORY_NAMES_SHOWN = 2;

const abbreviate = (names: string[]): string => {
  const shown = names.slice(0, FACTORY_NAMES_SHOWN).join(", ");
  const rest = names.length - FACTORY_NAMES_SHOWN;
  return rest > 0 ? `${shown} +${rest}` : shown;
};

/** Por que o sistema mandou visitar: as fábricas de score alto. */
const focusLabel = (visit: ClientVisit): string => {
  const names = (visit.focusFactories ?? [])
    .map((f) => factoryName(f.factory))
    .filter((name): name is string => Boolean(name));

  if (names.length === 0)
    return factoryName(visit.clientFactoryLink?.factory ?? null);
  return abbreviate(names);
};

/**
 * O que o vendedor de fato tratou, derivado das observações de estoque que ele
 * registrou. Pode incluir fábricas fora do foco: ele está na loja e aproveita
 * para levantar o estoque de outros catálogos.
 */
const treatedLabel = (visit: ClientVisit): string => {
  const names = (visit.treatedFactories ?? [])
    .map((f) => factoryName(f))
    .filter((name): name is string => Boolean(name));

  return names.length === 0 ? "—" : abbreviate(names);
};

const sellerLabel = (visit: ClientVisit): string =>
  visit.day?.schedule?.seller?.name ?? visit.day?.schedule?.owner?.name ?? "—";

const clientLabel = (visit: ClientVisit): string =>
  clientDisplayName(visit.clientFactoryLink?.client, "Cliente");

export default function VisitsContent() {
  const { companyClientId, clientId, client } = useClientRoute();
  const [page, setPage] = useState(1);
  const [scheduling, setScheduling] = useState(false);

  const variables = useMemo(
    () => ({
      companyClientId,
      input: {
        order: { by: "created_at", dir: "desc" },
        first: MAX_VISITS,
        after: null,
      },
    }),
    [companyClientId]
  );

  const {
    data: visitsData,
    loading: visitsLoading,
    refetch,
  } = useQuery<ClientVisitsQueryResponse>(CLIENT_VISITS_QUERY, {
    variables,
    skip: !companyClientId,
  });

  const initialVisits = useMemo<ClientVisit[]>(
    () => visitsData?.visitsByCompanyClient.edges.map((e) => e.node) ?? [],
    [visitsData]
  );
  const optimistic = useOptimisticList<ClientVisit>({
    initialData: initialVisits,
  });
  const table = useVisitsTable(optimistic.items);

  const totalCount = visitsData?.visitsByCompanyClient.totalCount ?? 0;
  // Passou do teto: o rodapé avisa, em vez de deixar a conta não fechar em
  // silêncio com o total que o servidor informou.
  const isTruncated = totalCount > optimistic.items.length;

  const totalPages = Math.max(1, Math.ceil(table.totalItems / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  // Paginação local: a lista inteira já está aqui, e recortar a página depois
  // do filtro é o que faz "página 1 de 3" bater com o que está na tela.
  const visits = useMemo(
    () =>
      table.displayedData.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      ),
    [table.displayedData, currentPage]
  );

  const isLoading = visitsLoading;

  if (isLoading && visits.length === 0) {
    return <VisitsSkeleton />;
  }

  return (
    <Table.Root sort={table.sort} data-tour="client-visits-table">
      <Table.CardHead>
        <Table.CardHead.Title>Visitas e ligações</Table.CardHead.Title>
        <Table.CardHead.Actions>
          <Filters
            resultCount={table.totalItems}
            resultLoading={visitsLoading}
            fields={table.filterFields}
            values={table.inputValues}
            onChange={table.setFilters}
          />
          {/* Visita ou ligação, marcada de onde se está olhando o cliente: a
              agenda da semana escolhida é criada no backend se não existir. */}
          <Button.Root
            type="button"
            appearance="solid"
            color="amber"
            size="sm"
            onClick={() => setScheduling(true)}
          >
            <Button.Icon icon={CalendarPlus} />
            <Button.Title>Marcar</Button.Title>
          </Button.Root>
        </Table.CardHead.Actions>
      </Table.CardHead>

      {/* Abaixo do desktop cada visita vira um cartão: as 8 colunas rolando de lado escondiam as ações. */}
      {/* `@container`: a largura que sobra depende do menu principal (aberto ou
          recolhido), e não só da janela. Coluna que sai desce para a vizinha. */}
      <div className="@container">
        <Table.Table cards>
          <Table.Header>
            <Table.Row>
              <Table.Head
                sortKey="date"
                sortFirst="desc"
                title={CLIENT_VISIT_COLUMN_HELP.date}
              >
                Data
              </Table.Head>
              {/* Motivo e fábricas tratadas saem de listas de fábricas por visita:
                não há um valor único por linha para comparar. */}
              {/* Duas colunas "Motivo" lado a lado não diziam qual era qual
                (crítica de 23/11/2026): esta é o porquê de ir; a outra, o
                porquê do resultado. */}
              <Table.Head title={CLIENT_VISIT_COLUMN_HELP.focus}>
                Por que ir
              </Table.Head>
              <Table.Head title={CLIENT_VISIT_COLUMN_HELP.treated}>
                Fábricas tratadas
              </Table.Head>
              <Table.Head
                sortKey="seller"
                title={CLIENT_VISIT_COLUMN_HELP.seller}
                className="desktop:@max-[800px]:hidden"
              >
                Responsável
              </Table.Head>
              <Table.Head
                sortKey="status"
                title={CLIENT_VISIT_COLUMN_HELP.status}
              >
                Status
              </Table.Head>
              <Table.Head
                sortKey="outcome"
                title={CLIENT_VISIT_COLUMN_HELP.outcome}
              >
                Resultado
              </Table.Head>
              <Table.Head
                sortKey="outcomeReason"
                title={CLIENT_VISIT_COLUMN_HELP.outcomeReason}
                className="desktop:@max-[1000px]:hidden"
              >
                Motivo do resultado
              </Table.Head>
              <Table.Head
                className="text-right"
                title={CLIENT_VISIT_COLUMN_HELP.actions}
              >
                Ações
              </Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {visits.length === 0 ? (
              <Table.Row>
                <Table.Cell colSpan={8}>
                  <EmptyState.Root flat>
                    <EmptyState.Icon>
                      <CalendarCheck />
                    </EmptyState.Icon>
                    <EmptyState.Title>
                      {table.totalUnfiltered > 0
                        ? "Nada encontrado"
                        : "Nenhuma visita ou ligação na agenda"}
                    </EmptyState.Title>
                    <EmptyState.Description>
                      {table.totalUnfiltered > 0
                        ? "Ajuste os filtros para encontrar a visita ou a ligação."
                        : "As visitas e ligações deste cliente aparecem aqui, de qualquer agenda da empresa."}
                    </EmptyState.Description>
                  </EmptyState.Root>
                </Table.Cell>
              </Table.Row>
            ) : (
              visits.map((v) => (
                <Table.Row key={v.id} className="group">
                  {/* Tipo junto da data, não em coluna própria: a tabela já tem
                    8 colunas e uma nona a faria rolar na horizontal. */}
                  <Table.Cell label="Data">
                    <Table.CellText variant="dim">
                      {formatDate(v.day?.date ?? v.actualVisitAt)}
                    </Table.CellText>
                    {/* No cartão (<1024px) o tipo sai daqui e vai para a linha
                      das ações, ao lado da situação (14/11/2026). */}
                    <Badge.ContactType
                      contactType={v.contactType}
                      className="max-desktop:hidden mt-2 flex"
                    />
                  </Table.Cell>
                  <Table.Cell card="title">
                    {/* O motivo combinado por quem marcou vem primeiro; as
                      fábricas do foco, quando houver, ficam como apoio. */}
                    <Table.CellText variant="strong">
                      {v.reason ?? focusLabel(v)}
                    </Table.CellText>
                    {v.reason && focusLabel(v) !== "—" && (
                      <Table.CellText variant="dim">
                        {focusLabel(v)}
                      </Table.CellText>
                    )}
                    <Table.CellText
                      variant="dim"
                      wrap={false}
                      className="desktop:@max-[800px]:block hidden"
                    >
                      {sellerLabel(v)}
                    </Table.CellText>
                  </Table.Cell>
                  <Table.Cell label="Fábricas tratadas">
                    <Table.CellText variant="dim">
                      {treatedLabel(v)}
                    </Table.CellText>
                  </Table.Cell>
                  <Table.Cell
                    label="Responsável"
                    className="desktop:@max-[800px]:hidden"
                  >
                    <Table.CellText variant="dim">
                      {sellerLabel(v)}
                    </Table.CellText>
                  </Table.Cell>
                  <Table.Cell card="status">
                    <div className="flex flex-wrap items-center gap-8">
                      <Badge.Root
                        color={VISIT_STATUS_COLOR[v.status]}
                        appearance="tinted"
                      >
                        <Badge.Text>{VISIT_STATUS_LABEL[v.status]}</Badge.Text>
                      </Badge.Root>
                      {/* Só no cartão: no desktop o tipo fica junto da data. */}
                      <Badge.ContactType
                        contactType={v.contactType}
                        className="desktop:hidden"
                      />
                    </div>
                  </Table.Cell>
                  <Table.Cell label="Resultado">
                    {v.outcome ? (
                      <Badge.Root
                        color={VISIT_OUTCOME_COLOR[v.outcome]}
                        appearance="tinted"
                      >
                        <Badge.Text>
                          {VISIT_OUTCOME_LABEL[v.outcome]}
                        </Badge.Text>
                      </Badge.Root>
                    ) : (
                      <Title variant="body-xs" color="muted">
                        —
                      </Title>
                    )}
                    {v.outcomeReason && (
                      <Table.CellText
                        variant="dim"
                        wrap={false}
                        className="desktop:@max-[1000px]:block hidden whitespace-normal"
                      >
                        {v.outcomeReason}
                      </Table.CellText>
                    )}
                  </Table.Cell>
                  <Table.Cell
                    label="Motivo do resultado"
                    className="desktop:@max-[1000px]:hidden"
                  >
                    <Table.CellText variant="dim">
                      {v.outcomeReason ?? "—"}
                    </Table.CellText>
                  </Table.Cell>
                  <Table.Cell card="actions">
                    <VisitRowActions
                      stock={{
                        visitId: v.id,
                        clientName: clientLabel(v),
                        onSaved: () => refetch(),
                      }}
                      edit={{
                        visit: {
                          id: v.id,
                          status: v.status,
                          outcome: v.outcome,
                          outcomeReason: v.outcomeReason,
                          notes: v.notes,
                        },
                        onUpdateOptimistic: (visitId, updates) =>
                          optimistic.updateOptimistic(
                            visitId,
                            updates as Partial<ClientVisit>
                          ),
                        onCommit: optimistic.commit,
                        onRollback: optimistic.rollback,
                      }}
                      remove={{
                        visitId: v.id,
                        visitLabel: `de ${formatDate(
                          v.day?.date ?? v.actualVisitAt
                        )}`,
                        onDeleted: () => refetch(),
                        onRemoveOptimistic: optimistic.removeOptimistic,
                        onCommit: optimistic.commit,
                        onRollback: optimistic.rollback,
                      }}
                    />
                  </Table.Cell>
                </Table.Row>
              ))
            )}
          </Table.Body>
        </Table.Table>
      </div>
      <Table.Footer>
        <Table.Footer.Info>
          {visitsLoading && visits.length > 0 && (
            <Loading.Spinner size="sm" className="mr-6 inline-block" />
          )}
          {table.totalItems > 0
            ? `${table.totalItems} na agenda · página ${currentPage} de ${totalPages}${
                isTruncated ? ` · mostrando as ${MAX_VISITS} mais recentes` : ""
              }`
            : "Nenhuma visita ou ligação na agenda"}
        </Table.Footer.Info>
        <Pagination.Smart
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </Table.Footer>

      <ScheduleVisitModal
        open={scheduling}
        onOpenChange={setScheduling}
        clientId={clientId}
        clientName={client.nomeFantasia ?? client.razaoSocial}
        onScheduled={() => refetch()}
      />
    </Table.Root>
  );
}
