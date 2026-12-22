/** Decimal chega como texto no GraphQL. */
export interface FactoryOrderStats {
  totalOrders: number;
  totalAmount: string;
  avgTicket: string;
  invoicedOrders: number;
  invoicedAmount: string;
  commissionAmount: string | null;
}

export interface FactoryOrderStatsResponse {
  orderStats: FactoryOrderStats;
}
