import { gql } from "@apollo/client";

/** Só o que a junção dos orçamentos usa: nome e embalagem do cadastro. */
export const QUOTE_PRODUCTS_QUERY = gql`
  query QuoteProducts($input: BaseListInput!) {
    quote_products: products(input: $input) {
      edges {
        node {
          id
          sku
          name
          unitPerPack
        }
      }
      totalCount
    }
  }
`;
