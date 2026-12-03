"use client";

import { useQuery } from "@apollo/client/react";
import { useCompleteList } from "@/hooks/useCompleteList";

import {
  PDF_COMPANY_FACTORY_QUERY,
  PDF_FACTORY_PAYMENT_TERMS_QUERY,
} from "./gql";
import {
  PdfCompanyFactoryData,
  PdfFactoryPaymentTermsData,
  PdfPaymentTermNode,
} from "./interface";

/**
 * Os nomes dos prazos cadastrados na fábrica do lote ("30/60/90", "À vista"),
 * para o campo de condição listar. Se a busca falhar, a lista fica vazia e o
 * campo continua aceitando o que for digitado.
 */
export function useFactoryTermNames(factoryId: string): string[] {
  const link = useQuery<PdfCompanyFactoryData>(PDF_COMPANY_FACTORY_QUERY, {
    variables: {
      input: {
        first: 1,
        filters: [{ field: "factory_id", operator: "eq", value: factoryId }],
      },
    },
    skip: !factoryId,
  });
  const companyFactoryId = link.data?.companyFactories.edges[0]?.node.id;
  // Prazos de uma fábrica são poucos por natureza: lista completa, sem teto
  // escondido (ver selectPaging.guard).
  const terms = useCompleteList<PdfFactoryPaymentTermsData, PdfPaymentTermNode>(
    PDF_FACTORY_PAYMENT_TERMS_QUERY,
    {
      filters: [
        {
          field: "company_factory_id",
          operator: "eq",
          value: companyFactoryId,
        },
      ],
    },
    getTermsConnection,
    { skip: !companyFactoryId, initialFirst: 50 }
  );
  return (terms.data?.factoryPaymentTerms.edges ?? [])
    .map((e) => e.node.name)
    .sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
}

const getTermsConnection = (data: PdfFactoryPaymentTermsData) =>
  data.factoryPaymentTerms;
