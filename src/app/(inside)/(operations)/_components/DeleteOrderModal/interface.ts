export interface DeleteOrderModalProps {
  /** Controlado: o gatilho mora fora (o "⋯"/ícone da linha, em RowActions). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  orderId: string;
  /** Código curto exibido na lista (ex.: #A1B2C3). */
  orderCode: string;
  /** Some da lista na hora; `onCommit`/`onRollback` confirmam ou devolvem. */
  onRemoveOptimistic: (id: string) => void;
  onCommit: () => void;
  onRollback: () => void;
  /** Depois de excluído (ex.: refazer a busca de quem não é otimista). */
  onDeleted?: () => void;
}

export interface DeleteOrderResponse {
  deleteOrder: {
    __typename?: "BaseResponse";
    status: boolean;
    message: string;
  };
}
