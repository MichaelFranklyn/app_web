"use client";

import { ConfirmModal } from "@/components/ConfirmModal";

interface LeaveImportModalProps {
  open: boolean;
  /** O que se perde ao sair, com as palavras do fluxo. */
  description: string;
  onLeave: () => void;
  onStay: () => void;
}

export function LeaveImportModal({
  open,
  description,
  onLeave,
  onStay,
}: LeaveImportModalProps) {
  return (
    <ConfirmModal
      open={open}
      onOpenChange={(next) => !next && onStay()}
      title="Sair sem importar?"
      description={description}
      cancelLabel="Continuar importando"
      confirmLabel="Sair e descartar"
      confirmColor="red"
      onConfirm={async () => onLeave()}
    />
  );
}
