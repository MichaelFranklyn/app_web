import { gql } from "@apollo/client";

/** O vínculo empresa×fábrica do lote: os prazos são cadastrados nele. */
export const PDF_COMPANY_FACTORY_QUERY = gql`
  query PdfCompanyFactory($input: BaseListInput!) {
    companyFactories(input: $input) {
      edges {
        node {
          id
        }
      }
    }
  }
`;

/** Os prazos já cadastrados na fábrica, para escolher no lugar de digitar. */
export const PDF_FACTORY_PAYMENT_TERMS_QUERY = gql`
  query PdfFactoryPaymentTerms($input: BaseListInput!) {
    factoryPaymentTerms(input: $input) {
      totalCount
      edges {
        node {
          id
          name
        }
      }
    }
  }
`;

/**
 * "Está certo": a leitura do PDF fica conferida e a fábrica aprende onde
 * ficam os campos lidos que ainda não tinham lugar aprendido.
 */
export const CONFIRM_ORDER_PDF_IMPORT_READING_MUTATION = gql`
  mutation ConfirmOrderPdfImportReading($batchId: UUID!, $fileId: UUID!) {
    confirmOrderPdfImportReading(batchId: $batchId, fileId: $fileId) {
      status
      message
    }
  }
`;
