"use client";

import { useFileUpload } from "@/services/upload";
import {
  guessBestSheet,
  guessHeaderRow,
  readWorkbook,
  SheetMatrix,
  splitAt,
} from "@/utils/import/reader";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";

import { EXTRACT_ORDER_FILE_MUTATION } from "../../../../../../_shared/orderFile/gql";
import { ExtractOrderFileResponse } from "../../../../../../_shared/orderFile/interface";
import { guessOrderSheet } from "../../../../../../_shared/orderFile/utils";
import { QuoteColumns, QuoteFile } from "./interface";
import {
  EMPTY_COLUMNS,
  guessQuoteColumns,
  itemsFromExtraction,
  itemsFromGrid,
} from "./utils";

type QuoteReading = Pick<
  QuoteFile,
  "grid" | "columns" | "items" | "unreadable"
>;

const joinCells = (cells: string[]) => cells.filter(Boolean).join(" · ");

const readGrid = (matrix: SheetMatrix): QuoteReading => {
  const { headers, rows, offLayoutRows } = splitAt(
    matrix,
    guessHeaderRow(matrix)
  );
  if (rows.length === 0) {
    throw new Error("Não encontramos produtos neste arquivo.");
  }
  const grid = { headers, rows };
  const columns = guessQuoteColumns(grid);
  return {
    grid,
    columns,
    items: itemsFromGrid(grid, columns),
    unreadable: (offLayoutRows ?? []).map(joinCells),
  };
};

/** Orçamentos enviados: leitura de cada arquivo e o que a pessoa ajusta nele. */
export function useQuoteFiles(factoryId: string) {
  const uploadFile = useFileUpload();
  const [extractFile] = useMutation<ExtractOrderFileResponse>(
    EXTRACT_ORDER_FILE_MUTATION
  );
  const [files, setFiles] = useState<QuoteFile[]>([]);

  const updateFile = (id: string, changes: Partial<QuoteFile>) =>
    setFiles((prev) =>
      prev.map((file) => (file.id === id ? { ...file, ...changes } : file))
    );

  const readFile = async (file: File): Promise<QuoteReading> => {
    if (!/\.pdf$/i.test(file.name)) {
      const workbook = await readWorkbook(file);
      const sheet = guessOrderSheet(workbook) ?? guessBestSheet(workbook);
      if (!sheet) throw new Error("A planilha está vazia.");
      return readGrid(workbook.sheets[sheet]);
    }
    const fileRef = await uploadFile(file);
    const res = await extractFile({
      variables: { input: { factoryId, fileName: file.name, fileRef } },
    });
    const payload = res.data?.extractOrderFile;
    if (!payload?.status || !payload.data) {
      throw new Error(payload?.message ?? "Não foi possível ler o PDF.");
    }
    const { items, rows, unreadableRows } = payload.data;
    if (!items?.length) {
      const reading = readGrid(rows);
      return {
        ...reading,
        unreadable: [...reading.unreadable, ...(unreadableRows ?? [])],
      };
    }
    return {
      grid: null,
      columns: EMPTY_COLUMNS,
      items: itemsFromExtraction(items),
      unreadable: unreadableRows ?? [],
    };
  };

  // Sem `useAsyncAction`: cada arquivo tem o próprio andamento e o próprio
  // erro, mostrados no cartão dele. Um aviso solto não diria qual falhou.
  const addFiles = async (selected: File[]) => {
    const added = selected.map((file) => ({ id: crypto.randomUUID(), file }));
    setFiles((prev) => [
      ...prev,
      ...added.map(({ id, file }) => ({
        id,
        fileName: file.name,
        status: "reading" as const,
        error: null,
        grid: null,
        columns: EMPTY_COLUMNS,
        items: [],
        unreadable: [],
        tierName: "",
        isTypingTier: false,
      })),
    ]);
    // Um por vez: ler PDF é pesado no servidor.
    for (const { id, file } of added) {
      try {
        updateFile(id, { ...(await readFile(file)), status: "ready" });
      } catch (error) {
        updateFile(id, {
          status: "error",
          error:
            error instanceof Error && error.message
              ? error.message
              : "Não foi possível ler este arquivo.",
        });
      }
    }
  };

  const removeFile = (id: string) =>
    setFiles((prev) => prev.filter((file) => file.id !== id));

  const setColumns = (id: string, columns: QuoteColumns) =>
    setFiles((prev) =>
      prev.map((file) =>
        file.id === id && file.grid
          ? { ...file, columns, items: itemsFromGrid(file.grid, columns) }
          : file
      )
    );

  const setTier = (id: string, tierName: string, isTypingTier: boolean) =>
    updateFile(id, { tierName, isTypingTier });

  return { files, addFiles, removeFile, setColumns, setTier };
}
