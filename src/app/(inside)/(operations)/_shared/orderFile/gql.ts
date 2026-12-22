import { gql } from "@apollo/client";

/** Extrai a grade de células de um PDF no backend (pdfplumber). Excel/CSV são lidos no browser. */
export const EXTRACT_ORDER_FILE_MUTATION = gql`
  mutation ExtractOrderFile($input: ExtractOrderFileInput!) {
    extractOrderFile(input: $input) {
      status
      message
      data {
        fileType
        rows
        unreadableRows
        items {
          sku
          name
          quantity
          unitPrice
          ipiRate
        }
      }
    }
  }
`;
