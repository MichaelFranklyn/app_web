import { Breadcrumb } from "@/components/Breadcrumb";
import { ChevronLeft } from "lucide-react";

interface Props {
  /** O lote aberto ("Lote Fábrica X", "Novo lote"); sem ele, está na lista. */
  current?: string;
}

/**
 * Onde se está: Configuração inicial › Pedidos em PDF › lote. No celular,
 * dentro de um lote, fica só a volta ("‹ Pedidos em PDF"): o caminho inteiro
 * quebrava em duas linhas com o separador solto (design critique, 07/12/2026).
 * O nome do lote já está no título logo abaixo.
 */
export function PdfBreadcrumb({ current }: Props) {
  const phoneHidden = current ? "max-tablet:hidden" : undefined;
  return (
    <Breadcrumb.Root>
      <Breadcrumb.Item href="/settings/import" className={phoneHidden}>
        Configuração inicial
      </Breadcrumb.Item>
      <Breadcrumb.Separator className={phoneHidden} />
      {current ? (
        <>
          <Breadcrumb.Item
            href="/settings/import/pdfs"
            className="inline-flex items-center gap-4"
          >
            <ChevronLeft
              aria-hidden
              className="tablet:hidden size-[16px] shrink-0"
            />
            Pedidos em PDF
          </Breadcrumb.Item>
          <Breadcrumb.Separator className="max-tablet:hidden" />
          <Breadcrumb.Item active className="max-tablet:hidden truncate">
            {current}
          </Breadcrumb.Item>
        </>
      ) : (
        <Breadcrumb.Item active>Pedidos em PDF</Breadcrumb.Item>
      )}
    </Breadcrumb.Root>
  );
}
