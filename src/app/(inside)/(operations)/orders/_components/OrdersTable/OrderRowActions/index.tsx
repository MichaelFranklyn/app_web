"use client";

import { RowActions, type RowAction } from "@/components/RowActions";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { ComponentProps, useState } from "react";
import { DeleteOrderModal } from "../../../../_components/DeleteOrderModal";

type Controlled = "open" | "onOpenChange";

interface Props {
  orderId: string;
  orderCode: string;
  /** Ausente quando a situação do pedido não permite remover (faturado). */
  remove?: Omit<ComponentProps<typeof DeleteOrderModal>, Controlled>;
}

/**
 * Abrir, editar e remover o pedido, no "⋯" da lista (pedido do usuário,
 * 02/12/2026). Editar leva ao detalhe com `?edit=1`: o modal completo precisa
 * dos prazos da fábrica, do arquivo e do frete, que a lista não carrega — lá
 * ele já abre sozinho (ver `useOrderMenu`).
 */
export function OrderRowActions({ orderId, orderCode, remove }: Props) {
  const router = useRouter();
  const [removeOpen, setRemoveOpen] = useState(false);
  const href = `/orders/${orderId}`;

  const actions: RowAction[] = [
    { label: "Abrir pedido", icon: Eye, onClick: () => router.push(href) },
    {
      label: "Editar pedido",
      icon: Pencil,
      onClick: () => router.push(`${href}?edit=1`),
    },
    {
      label: "Remover pedido",
      icon: Trash2,
      danger: true,
      absent: !remove,
      onClick: () => setRemoveOpen(true),
    },
  ];

  return (
    <RowActions label={`Ações do pedido ${orderCode}`} actions={actions}>
      {remove && (
        <DeleteOrderModal
          {...remove}
          open={removeOpen}
          onOpenChange={setRemoveOpen}
        />
      )}
    </RowActions>
  );
}
