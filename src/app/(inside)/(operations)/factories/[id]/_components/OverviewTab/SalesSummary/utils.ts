/** O mesmo dia do ano anterior ("29/02" vira "28/02"). */
export const oneYearBefore = (iso: string): string => {
  const [year, month, day] = iso.split("-");
  const safeDay = month === "02" && day === "29" ? "28" : day;
  return `${Number(year) - 1}-${month}-${safeDay}`;
};

/** Pedidos de UMA fábrica, feitos nos 12 meses que terminam em `todayIso`. */
export const buildLastYearInput = (factoryId: string, todayIso: string) => ({
  filters: [
    { field: "factory_id", operator: "eq", value: factoryId },
    { field: "order_date", operator: "gte", value: oneYearBefore(todayIso) },
    { field: "order_date", operator: "lte", value: todayIso },
  ],
});
