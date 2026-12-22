// `Card.Header` e `Table.CardHead` vêm de um módulo "use client": a partir de um
// Server Component eles chegam como referência opaca, e ler `.Actions` deles dá
// `undefined` ("Element type is invalid"). Como `loading.tsx` é server, este
// skeleton precisa ser client para acessar os subcomponentes.
"use client";

import { Card } from "@/components/Card";
import { Loading } from "@/components/Loading";
import { Table } from "@/components/Table";

/** Placeholder genérico de um card (título + ação opcional + linhas de conteúdo). */
function CardSkeleton({
  lines = 3,
  hasAction = false,
}: {
  lines?: number;
  hasAction?: boolean;
}) {
  return (
    <Card.Root>
      <Card.Header>
        <Loading.Skeleton text="body" className="w-32" />
        {hasAction && (
          <Card.Header.Actions>
            <Loading.Skeleton className="h-[28px] w-20" />
          </Card.Header.Actions>
        )}
      </Card.Header>
      <Card.Body>
        <div className="flex flex-col gap-10">
          {Array.from({ length: lines }).map((_, i) => (
            <Loading.Skeleton text="body-sm" key={i} className="w-full" />
          ))}
        </div>
      </Card.Body>
    </Card.Root>
  );
}

/**
 * Placeholder do CONTEÚDO do detalhe do cliente (área abaixo do cabeçalho).
 *
 * O layout client (`layout.tsx`) já renderiza breadcrumb, cabeçalho (com seu
 * próprio skeleton) e o menu interno — por isso este skeleton cobre só a
 * região de conteúdo, senão o chrome apareceria duplicado durante o loading.
 * Espelha a Visão geral (tela padrão de `/clients/[id]`): coluna principal
 * (endereço, vínculos, contatos) + coluna lateral (resumo, notas).
 */
export function ClientDetailSkeleton() {
  return (
    <div className="desktop:flex-row desktop:items-start flex flex-col gap-20">
      <div className="flex min-w-0 flex-1 flex-col gap-16">
        <Card.Root>
          <Card.Header>
            <Loading.Skeleton text="body" className="w-24" />
            <Card.Header.Actions>
              <Loading.Skeleton className="h-[28px] w-20" />
            </Card.Header.Actions>
          </Card.Header>
          <Card.Body>
            <Loading.Skeleton text="body-sm" className="mb-12 w-3/4" />
            <Loading.Skeleton shape="lg" className="h-50 w-full" />
          </Card.Body>
        </Card.Root>

        <Table.Root>
          <Table.CardHead>
            <Loading.Skeleton text="body" className="w-40" />
            <Table.CardHead.Actions>
              <Loading.Skeleton className="h-[28px] w-24" />
            </Table.CardHead.Actions>
          </Table.CardHead>
          <Table.Table>
            <Table.Header>
              <Table.Row>
                <Table.Head>Fábrica</Table.Head>
                <Table.Head>Vendedor</Table.Head>
                <Table.Head>Prioridade</Table.Head>
                <Table.Head>Frequência</Table.Head>
                <Table.Head>Última Visita</Table.Head>
                <Table.Head>Status</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              <Table.Skeleton columns={6} rows={3} />
            </Table.Body>
          </Table.Table>
        </Table.Root>

        <CardSkeleton lines={4} hasAction />
      </div>

      <div className="flex w-65 shrink-0 flex-col gap-12">
        <CardSkeleton lines={3} />
        <CardSkeleton lines={2} hasAction />
      </div>
    </div>
  );
}
