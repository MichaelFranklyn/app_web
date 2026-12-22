import { ActivePriceList } from "./interface";

/** Nome da tabela com a região, para diferenciar as que valem ao mesmo tempo. */
export const listLabel = (list: ActivePriceList): string =>
  list.region ? `${list.name} (${list.region})` : list.name;
