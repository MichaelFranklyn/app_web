"use client";

import { useEffect, useState } from "react";

interface Options {
  batchId: string;
  fileId: string;
  /** Há sinal de leitura errada: abrir sozinho faz sentido. */
  hasSigns: boolean;
  /** Outra coisa ocupa a tela (exclusão, importação): não se abre por cima. */
  isBlocked: boolean;
}

const seenKey = (fileId: string) => `pdf-teach-seen:${fileId}`;
const offKey = (batchId: string) => `pdf-teach-off:${batchId}`;

// Navegador sem sessionStorage (aba privada, cota): só não se lembra.
function read(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function remember(key: string) {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    /* sem memória: na pior hipótese, abre de novo na próxima visita */
  }
}

/**
 * O "mostre onde fica": aberto pelo botão ou sozinho, quando a leitura tem
 * sinal de erro. Sozinho, uma vez por PDF — e nunca mais neste lote depois
 * que a pessoa fechar sem salvar: ela já disse que não quer agora, e o
 * botão continua ali.
 */
export function useTeachPrompt({
  batchId,
  fileId,
  hasSigns,
  isBlocked,
}: Options) {
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    if (!hasSigns || isBlocked) return;
    if (read(offKey(batchId)) || read(seenKey(fileId))) return;
    remember(seenKey(fileId));
    setOpen(true);
  }, [batchId, fileId, hasSigns, isBlocked]);

  return {
    isOpen,
    setOpen,
    /** Fechou sem salvar: não abre mais sozinho neste lote. */
    dismiss: () => remember(offKey(batchId)),
  };
}
