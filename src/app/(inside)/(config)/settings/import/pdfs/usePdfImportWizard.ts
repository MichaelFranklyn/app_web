"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useMemo, useState } from "react";

import { useAsyncAction } from "@/hooks/useAsyncAction";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

import { useHistoryOptions } from "../useHistoryOptions";
import { useHistoryRun } from "../useHistoryRun";
import {
  CHANGE_ORDER_PDF_IMPORT_BATCH_FACTORY_MUTATION,
  CREATE_ORDER_PDF_IMPORT_BATCH_MUTATION,
  MARK_ORDER_PDF_IMPORT_FILES_IMPORTED_MUTATION,
  ORDER_PDF_IMPORT_BATCHES_QUERY,
} from "./gql";
import {
  ChangePdfImportBatchFactoryResponse,
  CreatePdfImportBatchResponse,
  MarkPdfImportFilesResponse,
  PdfDefaults,
  PdfFileOverride,
} from "./interface";
import { usePdfBatch } from "./usePdfBatch";
import { usePdfUpload } from "./usePdfUpload";
import {
  applySuggestions,
  batchDefaults,
  buildPdfCorrections,
  buildPdfRows,
  firstPdfToCheck,
  importedFileIds,
  pdfBatchPath,
  pdfStepBlocker,
} from "./utils";

export const PDF_STEPS = { BATCH: 0, FILES: 1, REVIEW: 2 } as const;

/**
 * O assistente dos PDFs: abre o lote (só a fábrica), sobe e lê até 20 PDFs e,
 * na prévia — ainda sem gravar nada —, acerta vendedor, situação e o cliente
 * que o PDF não identificou. Importa pelo mesmo caminho da planilha
 * (`importOrderHistory`). O lote fica no endereço (`/settings/import/pdfs/<id>`):
 * fechar a aba não perde o que já foi lido. Enquanto nada do lote virou pedido,
 * voltar ao passo 1 deixa trocar a fábrica (os PDFs lidos são relidos).
 */
export function usePdfImportWizard(initialBatchId: string | null) {
  const client = useApolloClient();
  const [batchId, setBatchId] = useState(initialBatchId);
  const [step, setStep] = useState<number>(
    initialBatchId ? PDF_STEPS.FILES : PDF_STEPS.BATCH
  );
  // A fábrica escolhida no passo 1; com o lote aberto, nulo = a do lote.
  const [factoryChoice, setFactoryChoice] = useState<string | null>(null);
  // No passo dos PDFs, um por vez: o da tela e os que a pessoa já viu. O
  // "Próximo PDF" só leva adiante com o da tela certo, e o "Revisar e
  // importar" só aparece no último, com todos vistos (pedido do usuário,
  // 08/12/2026: conferir PDF a PDF, sem padrão para todos).
  const [current, setCurrent] = useState(0);
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(new Set());
  // O que a pessoa acertou em cada PDF; `overrides` (abaixo) soma a isso o
  // que a leitura aprendeu da fábrica.
  const [typed, setOverrides] = useState<Record<string, PdfFileOverride>>({});
  // Só liga pelo botão da conferência, depois de a pessoa ver quem e qual fábrica.
  const [grantSellerAccess, setGrantSellerAccess] = useState(false);

  const options = useHistoryOptions();
  const upload = usePdfUpload(batchId);
  const pdf = usePdfBatch(batchId, upload.sending);
  const run = useHistoryRun();
  const leave = useLeaveGuard(upload.sending || run.running);
  const creating = useAsyncAction();
  const [createBatch] = useMutation<CreatePdfImportBatchResponse>(
    CREATE_ORDER_PDF_IMPORT_BATCH_MUTATION
  );
  const [changeFactory] = useMutation<ChangePdfImportBatchFactoryResponse>(
    CHANGE_ORDER_PDF_IMPORT_BATCH_FACTORY_MUTATION
  );
  const [markImported] = useMutation<MarkPdfImportFilesResponse>(
    MARK_ORDER_PDF_IMPORT_FILES_IMPORTED_MUTATION
  );

  const factoryId = factoryChoice ?? pdf.batch?.factoryId ?? null;
  const factoryLocked = (pdf.batch?.importedFiles ?? 0) > 0;
  const factoryChanged = Boolean(
    pdf.batch && factoryId && factoryId !== pdf.batch.factoryId
  );

  // Vendedor e situação de partida: os do lote (os antigos ainda os guardam);
  // a troca é feita em cada PDF.
  const defaults = useMemo<PdfDefaults>(
    () =>
      pdf.batch
        ? batchDefaults(pdf.batch)
        : { sellerId: null, status: "DELIVERED" },
    [pdf.batch]
  );

  const overrides = useMemo(
    () => applySuggestions(pdf.files, typed),
    [pdf.files, typed]
  );

  const build = useMemo(
    () =>
      pdf.batch
        ? buildPdfRows(pdf.batch, pdf.files, overrides, defaults)
        : { rows: [], problems: [], labels: {}, fileIds: [], fileRows: {} },
    [pdf.batch, pdf.files, overrides, defaults]
  );

  const setOverride = (fileId: string, change: PdfFileOverride) =>
    setOverrides((all) => ({
      ...all,
      [fileId]: { ...all[fileId], ...change },
    }));

  const openFiles = useMemo(
    () => pdf.files.filter((f) => f.status !== "IMPORTED"),
    [pdf.files]
  );
  // O índice se acomoda quando um PDF sai ou entra no lote.
  const fileIndex = Math.min(current, Math.max(openFiles.length - 1, 0));
  const shownFile = openFiles[fileIndex] ?? null;
  const seen = useMemo(
    () => (shownFile ? new Set([...seenIds, shownFile.id]) : seenIds),
    [seenIds, shownFile]
  );
  const isLastFile = fileIndex >= openFiles.length - 1;
  const shownBlocker = shownFile
    ? pdfStepBlocker(defaults, shownFile, overrides[shownFile.id])
    : null;
  const pendingFile = firstPdfToCheck(openFiles, seen, defaults, overrides);

  const goToFile = (index: number) => {
    setSeenIds(seen);
    setCurrent(index);
  };

  const resetFiles = () => {
    setCurrent(0);
    setSeenIds(new Set());
  };

  /**
   * O lote recém-aberto passa a morar no endereço dele sem remontar a tela
   * (o `replaceState` do navegador conversa com o roteador do Next).
   */
  const openBatch = (id: string) => {
    setBatchId(id);
    setOverrides({});
    resetFiles();
    run.reset();
    window.history.replaceState(null, "", pdfBatchPath(id));
  };

  const runInput = () => ({
    rows: build.rows,
    problems: build.problems,
    quantityUnit: "UNITS" as const,
    // Sempre: cliente e produto que faltam entram marcados para conferir
    // depois (pedido do usuário, 02/12/2026 — a escolha só atrapalhava).
    createMissingClients: true,
    createMissingProducts: true,
    grantSellerAccess,
  });

  const submitBatch = () =>
    creating.execute(
      async () => {
        const res = await createBatch({
          variables: { input: { factoryId } },
        });
        const payload = res.data?.createOrderPdfImportBatch;
        if (!payload?.status || !payload.data) {
          throw new Error(payload?.message ?? "Não foi possível abrir o lote.");
        }
        return payload.data;
      },
      {
        errorMessage: "Não foi possível abrir o lote.",
        onSuccess: (batch) => {
          openBatch(batch.id);
          setStep(PDF_STEPS.FILES);
          void client.refetchQueries({
            include: [ORDER_PDF_IMPORT_BATCHES_QUERY],
          });
        },
      }
    );

  /**
   * Troca a fábrica do lote: os PDFs lidos voltam para a leitura com o modelo
   * da nova fábrica, então os acertos feitos na prévia de cada um caem.
   */
  const submitFactory = (id: string, nextFactoryId: string) =>
    creating.execute(
      async () => {
        const res = await changeFactory({
          variables: { id, factoryId: nextFactoryId },
        });
        const payload = res.data?.changeOrderPdfImportBatchFactory;
        if (!payload?.status) {
          throw new Error(
            payload?.message ?? "Não foi possível trocar a fábrica."
          );
        }
      },
      {
        errorMessage: "Não foi possível trocar a fábrica.",
        onSuccess: () => {
          setFactoryChoice(null);
          setOverrides({});
          run.reset();
          void pdf.reload();
          void client.refetchQueries({
            include: [ORDER_PDF_IMPORT_BATCHES_QUERY],
          });
          setStep(PDF_STEPS.FILES);
        },
      }
    );

  const importNow = async () => {
    const result = await run.confirm(runInput());
    if (!result || !batchId) return;
    const fileIds = importedFileIds(build, pdf.files, result, overrides);
    if (fileIds.length > 0) {
      // Se falhar, o pior é o PDF continuar "Lido": importar de novo não
      // duplica (o pedido já existe e conta como "já importado").
      // `historyBatchId` amarra o PDF à importação: desfazê-la o devolve a
      // "Lido", pronto para importar de novo.
      await markImported({
        variables: {
          batchId,
          fileIds,
          historyBatchId: result.batchId ?? null,
          // O que ficou na condição e no cliente ensina a leitura desta fábrica.
          corrections: buildPdfCorrections(pdf.files, fileIds, overrides),
        },
      }).catch(() => null);
    }
    void pdf.reload();
    void client.refetchQueries({ include: [ORDER_PDF_IMPORT_BATCHES_QUERY] });
  };

  const next = async () => {
    if (step === PDF_STEPS.BATCH) {
      if (!batchId) await submitBatch();
      else if (factoryChanged && factoryId) {
        await submitFactory(batchId, factoryId);
      } else setStep(PDF_STEPS.FILES);
    } else if (step === PDF_STEPS.FILES) {
      if (!isLastFile) goToFile(fileIndex + 1);
      else if (await run.check(runInput())) setStep(PDF_STEPS.REVIEW);
    } else {
      await importNow();
    }
  };

  /** Na conferência: libera a fábrica aos vendedores que não a atendem e confere de novo. */
  const includeSellerAccess = async () => {
    setGrantSellerAccess(true);
    await run.check({ ...runInput(), grantSellerAccess: true });
  };

  /** Depois de importar: volta aos PDFs do mesmo lote para mandar mais. */
  const sendMore = () => {
    setOverrides({});
    resetFiles();
    run.reset();
    setStep(PDF_STEPS.FILES);
  };

  const back = () => {
    if (step === PDF_STEPS.FILES && fileIndex > 0) {
      goToFile(fileIndex - 1);
      return;
    }
    if (step === PDF_STEPS.REVIEW) run.resetPreview();
    setStep((s) => Math.max(s - 1, 0));
  };

  const canAdvance =
    step === PDF_STEPS.BATCH
      ? Boolean(factoryId)
      : step === PDF_STEPS.FILES
        ? !upload.sending &&
          !shownBlocker &&
          (isLastFile
            ? !pdf.reading && pendingFile === null && build.rows.length > 0
            : true)
        : (run.preview?.ordersCreated ?? 0) > 0;

  return {
    step,
    setStep,
    batchId,
    form: {
      factoryId,
      setFactoryId: setFactoryChoice,
      factoryLocked,
      factoryChanged,
      creating: creating.isLoading,
    },
    defaults,
    files: {
      open: openFiles,
      index: fileIndex,
      isLast: isLastFile,
      blocker: shownBlocker,
      pending: pendingFile,
      goTo: goToFile,
    },
    options,
    pdf,
    upload,
    overrides,
    setOverride,
    build,
    run,
    leave,
    includeSellerAccess,
    canAdvance,
    next,
    back,
    sendMore,
  };
}
