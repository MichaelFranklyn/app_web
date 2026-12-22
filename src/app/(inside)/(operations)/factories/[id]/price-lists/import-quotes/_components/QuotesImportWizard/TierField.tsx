import { Button } from "@/components/Button";
import { Input, SelectOption } from "@/components/Input";
import { ChangeEvent } from "react";

interface Props {
  tierName: string;
  isTyping: boolean;
  options: string[];
  isDerived: boolean;
  onChange: (tierName: string, isTyping: boolean) => void;
}

const CREATE_VALUE = "__create__";
const LABEL = "De qual nível comercial são estes preços?";

/** Nível do orçamento inteiro: da lista, ou um nome novo. */
export function TierField({
  tierName,
  isTyping,
  options,
  isDerived,
  onChange,
}: Props) {
  // Com um nome sendo digitado aqui, ele próprio está em `options`.
  const others = options.filter((name) => name !== tierName.trim());
  const hasList = isTyping ? others.length > 0 : options.length > 0;

  if (isTyping || !hasList) {
    return (
      <div className="flex flex-col gap-8">
        <Input.Text
          label={LABEL}
          required
          value={tierName}
          placeholder="Ex: Ouro"
          maxLength={50}
          error={
            isDerived
              ? "Este nível é calculado a partir de outro e não recebe preços. Use outro nome."
              : undefined
          }
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onChange(e.target.value, true)
          }
        />
        {hasList && (
          <Button.Root
            type="button"
            appearance="ghost"
            color="neutral"
            size="sm"
            className="self-start"
            onClick={() => onChange("", false)}
          >
            <Button.Title>Escolher da lista</Button.Title>
          </Button.Root>
        )}
      </div>
    );
  }

  const selectOptions: SelectOption[] = [
    ...options.map((name) => ({ value: name, label: name })),
    { value: CREATE_VALUE, label: "Criar outro nível" },
  ];

  return (
    <Input.Select
      label={LABEL}
      required
      placeholder="Escolha o nível"
      options={selectOptions}
      value={selectOptions.find((o) => o.value === tierName) ?? null}
      variant="single"
      disabledClear
      onChange={(val: SelectOption | SelectOption[] | null) => {
        const opt = Array.isArray(val) ? val[0] : val;
        if (opt?.value === CREATE_VALUE) onChange("", true);
        else onChange(opt ? String(opt.value) : "", false);
      }}
    />
  );
}
