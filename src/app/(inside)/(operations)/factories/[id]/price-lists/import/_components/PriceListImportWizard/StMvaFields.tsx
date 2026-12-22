"use client";

import { ColumnChoice } from "@/utils/import/columns";
import { FieldMapper } from "@/components/Import";

import { formatRateSample } from "./preview";

export interface StMvaChoices {
  mva: ColumnChoice;
  icmsCredit: ColumnChoice;
  internalRate: ColumnChoice;
}

export const EMPTY_ST_MVA: StMvaChoices = {
  mva: { kind: "none" },
  icmsCredit: { kind: "none" },
  internalRate: { kind: "none" },
};

/** ST está configurado quando os três componentes têm origem definida. */
export const isStMvaComplete = (st: StMvaChoices): boolean =>
  st.mva.kind !== "none" &&
  st.icmsCredit.kind !== "none" &&
  st.internalRate.kind !== "none";

export const isStMvaPartial = (st: StMvaChoices): boolean =>
  !isStMvaComplete(st) &&
  (st.mva.kind !== "none" ||
    st.icmsCredit.kind !== "none" ||
    st.internalRate.kind !== "none");

interface Props {
  headers: string[];
  value: StMvaChoices;
  onChange: (value: StMvaChoices) => void;
  rows: string[][];
  asFraction: boolean;
}

/** Os três componentes do ST por MVA — o container (card/título) é de quem usa. */
export function StMvaFields({
  headers,
  value,
  onChange,
  rows,
  asFraction,
}: Props) {
  const formatSample = (sample: string) => formatRateSample(sample, asFraction);
  return (
    <div className="flex flex-col gap-12">
      <FieldMapper
        label="MVA"
        help="Na planilha costuma aparecer como MVA ou IVA. Produto com zero não paga ST."
        headers={headers}
        rows={rows}
        formatSample={formatSample}
        choice={value.mva}
        onChange={(mva) => onChange({ ...value, mva })}
      />
      <FieldMapper
        label="Crédito de ICMS"
        help="O ICMS que a fábrica já pagou. O sistema desconta do ST."
        headers={headers}
        rows={rows}
        formatSample={formatSample}
        choice={value.icmsCredit}
        onChange={(icmsCredit) => onChange({ ...value, icmsCredit })}
      />
      <FieldMapper
        label="Alíquota interna"
        help="O ICMS do estado do cliente."
        headers={headers}
        rows={rows}
        formatSample={formatSample}
        choice={value.internalRate}
        onChange={(internalRate) => onChange({ ...value, internalRate })}
      />
    </div>
  );
}
