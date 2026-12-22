import { ChoiceCardGroup, ChoiceCardOption } from "@/components/ChoiceCard";
import { Emphasis } from "@/components/Emphasis";
import { Title } from "@/components/Title";
import { formatMoney, formatQuantity } from "@/utils/format/masks";

type PriceUnit = "unit" | "pack";

interface PriceExample {
  name: string;
  unitPerPack: number;
  prices: { unitPrice: number }[];
}

interface Props {
  /** Produto do arquivo vendido em embalagem com mais de uma unidade. */
  example: PriceExample;
  /** null = ainda não respondida. */
  pricesPerUnit: boolean | null;
  onChange: (pricesPerUnit: boolean) => void;
}

/**
 * O preço do arquivo é de uma unidade ou da embalagem inteira? Perguntado com
 * um produto do próprio arquivo e com a conta pronta em cada resposta: quem
 * vende reconhece o valor certo sem precisar entender a regra. Errar aqui
 * grava a tabela toda com preço 12 vezes maior ou menor.
 */
export function PriceUnitChoice({ example, pricesPerUnit, onChange }: Props) {
  const price = example.prices[0].unitPrice;
  const pack = formatQuantity(example.unitPerPack);
  const question = `${formatMoney(price)} é o preço de quê?`;

  const options: ChoiceCardOption<PriceUnit>[] = [
    {
      value: "unit",
      label: "De 1 unidade",
      hint: `A embalagem com ${pack} custa ${formatMoney(price * example.unitPerPack)}.`,
    },
    {
      value: "pack",
      label: `Da embalagem com ${pack}`,
      hint: `As ${pack} unidades juntas custam ${formatMoney(price)}.`,
    },
  ];

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-4">
        <Title variant="heading-sm">{question}</Title>
        <Title variant="body-sm" color="muted">
          No arquivo, o produto <Emphasis>{example.name}</Emphasis> está com
          esse preço. Sua resposta vale para todos os produtos.
        </Title>
      </div>
      <ChoiceCardGroup
        aria-label={question}
        className="tablet:grid-cols-2"
        options={options}
        value={pricesPerUnit === null ? null : pricesPerUnit ? "unit" : "pack"}
        onChange={(value) => onChange(value === "unit")}
      />
    </div>
  );
}
