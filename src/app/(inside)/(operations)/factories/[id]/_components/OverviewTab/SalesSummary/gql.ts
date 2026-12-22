import { gql } from "@apollo/client";

export const FACTORY_ORDER_STATS_QUERY = gql`
  query FactoryOrderStats($input: BaseListInput) {
    orderStats(input: $input) {
      totalOrders
      totalAmount
      avgTicket
      invoicedOrders
      invoicedAmount
      commissionAmount
    }
  }
`;
