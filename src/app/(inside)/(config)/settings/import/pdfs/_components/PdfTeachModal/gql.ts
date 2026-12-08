import { gql } from "@apollo/client";

/** Uma página do PDF: a imagem e as palavras com número, onde se clica. */
export const ORDER_PDF_IMPORT_FILE_PAGE_QUERY = gql`
  query OrderPdfImportFilePage($batchId: UUID!, $fileId: UUID!, $page: Int!) {
    orderPdfImportFilePage(batchId: $batchId, fileId: $fileId, page: $page) {
      status
      message
      data {
        page
        pageCount
        width
        height
        image
        words {
          text
          left
          right
          top
          bottom
        }
      }
    }
  }
`;

/** O preço clicado: o título da coluna e, se tem impostos, a coluna sem eles. */
export const ORDER_PDF_IMPORT_PRICE_CHECK_QUERY = gql`
  query OrderPdfImportPriceCheck(
    $batchId: UUID!
    $fileId: UUID!
    $mark: OrderPdfTeachMarkInput!
  ) {
    orderPdfImportPriceCheck(batchId: $batchId, fileId: $fileId, mark: $mark) {
      status
      message
      data {
        sample
        label
        labelHasTaxes
        netLabel
        netValue
      }
    }
  }
`;

/**
 * Os cliques viram posição aprendida da fábrica; o PDF é relido na hora e os
 * outros do lote, em segundo plano. O lote volta pelo refetch da página.
 */
export const TEACH_ORDER_PDF_IMPORT_FILE_MUTATION = gql`
  mutation TeachOrderPdfImportFile(
    $batchId: UUID!
    $fileId: UUID!
    $marks: [OrderPdfTeachMarkInput!]!
    $priceHasTaxes: Boolean
  ) {
    teachOrderPdfImportFile(
      batchId: $batchId
      fileId: $fileId
      marks: $marks
      priceHasTaxes: $priceHasTaxes
    ) {
      status
      message
      data {
        learned
        missed
        pricedItems
        rereadFiles
      }
    }
  }
`;
