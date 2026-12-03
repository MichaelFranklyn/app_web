"use client";

import { Button } from "@/components/Button";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useInvalidateQueriesClient } from "@/hooks/useInvalidateQueries";
import { useMutation } from "@apollo/client/react";
import { Trash2 } from "lucide-react";
import { DELETE_ORDER_MUTATION } from "@/graphql/orders";
import { ORDER_CACHE_FIELDS } from "@/utils/cacheFields";
import { DeleteOrderModalProps, DeleteOrderResponse } from "./interface";

export function DeleteOrderModal({
  orderId,
  orderCode,
  onRemoveOptimistic,
  onCommit,
  onRollback,
  onDeleted,
  open,
  onOpenChange,
}: DeleteOrderModalProps) {
  const invalidateClient = useInvalidateQueriesClient();
  const [deleteOrder] = useMutation<DeleteOrderResponse>(DELETE_ORDER_MUTATION);

  return (
    <ConfirmModal
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        open === undefined && (
          <Button.Root
            appearance="ghost"
            color="red"
            size="sm"
            isIconOnly
            aria-label="Remover pedido"
            onClick={(e) => e.stopPropagation()}
          >
            <Button.Icon icon={Trash2} />
          </Button.Root>
        )
      }
      title="Remover pedido"
      description={`Remover o pedido ${orderCode}? Ele sai das listas e dos totais. Esta ação não pode ser desfeita.`}
      confirmLabel="Remover"
      successMessage="Pedido removido"
      onBeforeConfirm={() => onRemoveOptimistic(orderId)}
      onConfirm={async () => {
        const res = await deleteOrder({ variables: { id: orderId } });
        if (!res.data?.deleteOrder?.status) {
          throw new Error(
            res.data?.deleteOrder?.message ?? "Erro ao remover pedido"
          );
        }
      }}
      onSuccess={() => {
        onCommit();
        onDeleted?.();
        // O pedido some de /orders, dos KPIs, da aba da fábrica e da última
        // compra do cliente — quem estiver em cache refaz a busca.
        void invalidateClient(ORDER_CACHE_FIELDS);
      }}
      onError={onRollback}
    />
  );
}
