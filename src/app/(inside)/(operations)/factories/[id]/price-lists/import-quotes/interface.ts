export interface QuoteProductNode {
  id: string;
  sku: string | null;
  name: string;
  /** Decimal: chega como texto ou número. */
  unitPerPack: string | number | null;
}

export interface QuoteProductsData {
  quote_products: {
    edges: { node: QuoteProductNode }[];
    totalCount: number;
  };
}
