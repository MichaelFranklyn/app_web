import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ICON_SIZE } from "@/components/Icon";
import { Title } from "@/components/Title";
import { cn } from "@/lib/utils";
import {
  Copy,
  FilePlus,
  FileSpreadsheet,
  Files,
  LucideIcon,
} from "lucide-react";

interface Props {
  /** Ausente quando o plano não tem importação em massa (BULK_IMPORT). */
  onImport?: () => void;
  /** Junta vários orçamentos em uma tabela. Mesmo recurso de plano. */
  onQuotes?: () => void;
  onManual: () => void;
  /** Ausente com menos de 2 tabelas: não há "outra" tabela para clonar. */
  onClone?: () => void;
}

interface ChoiceCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action: string;
  primary?: boolean;
  onClick: () => void;
}

function ChoiceCard({
  icon,
  title,
  description,
  action,
  primary,
  onClick,
}: ChoiceCardProps) {
  const Icon = icon;
  return (
    <Card.Root inset tone="transparent">
      <Card.Body padding="compact">
        <div className="flex items-center gap-8">
          <Icon
            size={ICON_SIZE.md}
            className={
              primary
                ? "text-(--color-action-text)"
                : "text-(--color-text-muted)"
            }
          />
          <Title variant="body-sm" weight="medium">
            {title}
          </Title>
        </div>
        <Title variant="body-xs" color="muted" className="block grow">
          {description}
        </Title>
        <Button.Root
          type="button"
          appearance={primary ? "solid" : "outline"}
          color={primary ? "amber" : "neutral"}
          size="sm"
          onClick={onClick}
        >
          <Button.Icon icon={icon} />
          <Button.Title>{action}</Button.Title>
        </Button.Root>
      </Card.Body>
    </Card.Root>
  );
}

/**
 * A pergunta que abre "Nova tabela": de onde vêm os preços?
 *
 * Mesmo desenho do "Importar pedido". Importar e clonar moravam num menu
 * "Mais ações" ao lado do botão — escondidos atrás de um "⋯" que o usuário
 * não abria. Aqui as idas ficam lado a lado, cada uma dizendo o que faz.
 */
export function NewPriceListChoice({
  onImport,
  onQuotes,
  onManual,
  onClone,
}: Props) {
  const count = [onImport, onQuotes, onManual, onClone].filter(Boolean).length;
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-16",
        count === 3 ? "tablet:grid-cols-3" : "tablet:grid-cols-2"
      )}
    >
      {onImport && (
        <ChoiceCard
          icon={FileSpreadsheet}
          title="Importar planilha da fábrica"
          description="Suba a planilha de preços da fábrica. Os produtos e os preços entram juntos, e você confere antes de gravar."
          action="Importar planilha"
          primary
          onClick={onImport}
        />
      )}
      {onQuotes && (
        <ChoiceCard
          icon={Files}
          title="Montar a partir de orçamentos"
          description="Para fábrica que não envia a tabela. Suba os orçamentos feitos nela, quantos forem, e juntamos os preços."
          action="Usar orçamentos"
          onClick={onQuotes}
        />
      )}
      <ChoiceCard
        icon={FilePlus}
        title="Sem importação"
        description="Crie a tabela vazia, só com nome e vigência. Os preços você lança depois, produto por produto."
        action="Criar sem importação"
        primary={!onImport}
        onClick={onManual}
      />
      {onClone && (
        <ChoiceCard
          icon={Copy}
          title="Copiar outra tabela"
          description="Parte de uma tabela que já existe, com os mesmos preços. Bom para um reajuste."
          action="Clonar tabela"
          onClick={onClone}
        />
      )}
    </div>
  );
}
