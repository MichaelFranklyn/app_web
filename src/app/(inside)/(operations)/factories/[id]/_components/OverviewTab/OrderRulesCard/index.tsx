"use client";

import { Card } from "@/components/Card";
import { HelpTooltip } from "@/components/HelpTooltip";
import { Title } from "@/components/Title";
import { formatMoney } from "@/utils/format/masks";
import { plural } from "@/utils/format/plural";
import { CompanyFactoryDetail } from "../../../interface";

interface Props {
  companyFactory: CompanyFactoryDetail;
}

/** O que a fábrica exige e oferece em cada pedido. */
export function OrderRulesCard({ companyFactory }: Props) {
  const {
    minOrderAmount,
    freeFreightCifAmount,
    ipiInOrder,
    deliveryEstimateDays,
    installmentDueBasis,
  } = companyFactory;

  return (
    <Card.Root>
      <Card.Header>
        <Card.Header.Title>
          Regras do pedido
          <HelpTooltip
            label="O que são as regras do pedido?"
            content={
              <div className="flex flex-col gap-2">
                <Title variant="label" weight="semibold">
                  Regras do pedido
                </Title>
                <Title variant="body-sm">
                  O que o sistema aplica quando alguém faz um pedido desta
                  fábrica. No frete CIF, quem paga a entrega é a fábrica.
                </Title>
                <Title variant="body-sm" color="muted">
                  Para alterar, use o botão Editar no topo da página.
                </Title>
              </div>
            }
          />
        </Card.Header.Title>
      </Card.Header>
      <Card.Body padding="compact">
        <Card.Item variant="stat">
          <Card.Item.Label>Pedido mínimo</Card.Item.Label>
          <Card.Item.Value>
            {minOrderAmount != null
              ? formatMoney(Number(minOrderAmount))
              : "Sem mínimo"}
          </Card.Item.Value>
        </Card.Item>
        <Card.Item variant="stat">
          <Card.Item.Label>Frete grátis (CIF)</Card.Item.Label>
          <Card.Item.Value>
            {freeFreightCifAmount != null
              ? `A partir de ${formatMoney(Number(freeFreightCifAmount))}`
              : "Não oferece"}
          </Card.Item.Value>
        </Card.Item>
        <Card.Item variant="stat">
          <Card.Item.Label>Prazo de entrega</Card.Item.Label>
          <Card.Item.Value>
            {deliveryEstimateDays != null
              ? plural(deliveryEstimateDays, "dia", "dias")
              : "Não informado"}
          </Card.Item.Value>
        </Card.Item>
        <Card.Item variant="stat">
          <Card.Item.Label>IPI cobrado no pedido</Card.Item.Label>
          <Card.Item.Value>{ipiInOrder ? "Sim" : "Não"}</Card.Item.Value>
        </Card.Item>
        <Card.Item variant="stat" bordered={false}>
          <Card.Item.Label>Prazo do boleto conta</Card.Item.Label>
          <Card.Item.Value>
            {installmentDueBasis === "Pedido"
              ? "Do dia do pedido"
              : "Do dia do faturamento"}
          </Card.Item.Value>
        </Card.Item>
      </Card.Body>
    </Card.Root>
  );
}
