"use client";

import { useAsyncAction } from "@/hooks/useAsyncAction";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { useMemo, useState } from "react";

import {
  ORDER_PDF_IMPORT_BATCH_QUERY,
  ORDER_PDF_IMPORT_BATCHES_QUERY,
} from "../../gql";
import { PdfImportFile } from "../../interface";
import {
  ORDER_PDF_IMPORT_FILE_PAGE_QUERY,
  ORDER_PDF_IMPORT_PRICE_CHECK_QUERY,
  TEACH_ORDER_PDF_IMPORT_FILE_MUTATION,
} from "./gql";
import {
  PdfFilePageResponse,
  PdfPageWord,
  PdfPriceCheckResponse,
  PdfPriceQuestion,
  PdfTeachField,
  PdfTeachMarks,
  PdfTeachResult,
  TeachPdfImportFileResponse,
} from "./interface";
import {
  answerPriceMarks,
  assignMark,
  dropPriceMarks,
  marksInput,
  nextOpenStep,
  priceQuestion,
  teachSteps,
} from "./utils";

interface Options {
  batchId: string;
  file: PdfImportFile;
  open: boolean;
}

/**
 * O estado do "mostre onde fica": a página à vista, o passo atual e o que já
 * foi apontado. Apontar uma palavra responde o passo e passa ao próximo sem
 * resposta; salvar ensina a fábrica e relê o PDF. O clique no preço espera a
 * resposta de "esse preço já tem os impostos somados?" antes de andar.
 */
export function usePdfTeach({ batchId, file, open }: Options) {
  const steps = useMemo(() => teachSteps(file), [file]);
  const [page, setPage] = useState(0);
  const [marks, setMarks] = useState<PdfTeachMarks>({});
  const [current, setCurrent] = useState<PdfTeachField | null>(steps[0].field);
  // A pergunta do preço à vista, e a resposta: nula é "não perguntado".
  const [question, setQuestion] = useState<PdfPriceQuestion | null>(null);
  const [priceHasTaxes, setPriceHasTaxes] = useState<boolean | null>(null);
  const [result, setResult] = useState<{
    data: PdfTeachResult;
    message: string;
  } | null>(null);

  const query = useQuery<PdfFilePageResponse>(
    ORDER_PDF_IMPORT_FILE_PAGE_QUERY,
    {
      variables: { batchId, fileId: file.id, page },
      skip: !open,
      // A imagem da página não muda com o que se aprende: a do cache serve.
      fetchPolicy: "cache-first",
    }
  );
  const response = query.data?.orderPdfImportFilePage;
  const pageData = response?.status ? response.data : null;
  const pageError =
    query.error || (response && !response.status) ? true : false;

  const [teach] = useMutation<TeachPdfImportFileResponse>(
    TEACH_ORDER_PDF_IMPORT_FILE_MUTATION,
    {
      // O PDF relido (e os outros, que voltam a "lendo") chega pela lista.
      refetchQueries: [
        ORDER_PDF_IMPORT_BATCH_QUERY,
        ORDER_PDF_IMPORT_BATCHES_QUERY,
      ],
      awaitRefetchQueries: true,
    }
  );
  const [checkPrice, { loading: checkingPrice }] =
    useLazyQuery<PdfPriceCheckResponse>(ORDER_PDF_IMPORT_PRICE_CHECK_QUERY, {
      fetchPolicy: "network-only",
    });
  const { execute, isLoading: saving } = useAsyncAction();

  const clearPrice = () => {
    setQuestion(null);
    setPriceHasTaxes(null);
  };

  /** Pergunta do preço clicado; sem resposta do servidor, o passo só anda. */
  const askPrice = async (word: PdfPageWord) => {
    try {
      const [mark] = marksInput({ ITEM_PRICE: { page, word } });
      const { data } = await checkPrice({
        variables: { batchId, fileId: file.id, mark },
      });
      const check = data?.orderPdfImportPriceCheck;
      if (check?.status && check.data) return priceQuestion(check.data);
    } catch {
      // A pergunta é ajuda: se falhar, vale o título da coluna, como antes.
    }
    return null;
  };

  const pick = async (word: PdfPageWord) => {
    if (!current || question || checkingPrice) return;
    const next = assignMark(marks, current, { page, word });
    setMarks(next);
    if (current !== "ITEM_PRICE") {
      if (!("ITEM_PRICE" in next)) clearPrice();
      setCurrent(nextOpenStep(steps, next, current));
      return;
    }
    clearPrice();
    const asked = await askPrice(word);
    if (asked) setQuestion(asked);
    else setCurrent(nextOpenStep(steps, next, current));
  };

  /** A resposta da pergunta do preço: guarda e passa ao próximo passo. */
  const answerPrice = (hasTaxes: boolean) => {
    const next = question ? answerPriceMarks(marks, question, hasTaxes) : marks;
    setMarks(next);
    setPriceHasTaxes(hasTaxes);
    setQuestion(null);
    setCurrent(nextOpenStep(steps, next, "ITEM_PRICE"));
  };

  /** Volta ao passo, sem a resposta que ele tinha. */
  const redo = (field: PdfTeachField) => {
    if (question && field !== "ITEM_PRICE") return;
    if (field === "ITEM_PRICE") clearPrice();
    setMarks((existing) => dropPriceMarks(existing, field));
    setCurrent(field);
  };

  /** "Não tem neste PDF": o passo fica respondido, sem nada a aprender. */
  const skip = (field: PdfTeachField) => {
    if (field === "ITEM_PRICE") clearPrice();
    const next = { ...dropPriceMarks(marks, field), [field]: null };
    setMarks(next);
    setCurrent(nextOpenStep(steps, next, field));
  };

  const reset = () => {
    setMarks({});
    setCurrent(steps[0].field);
    setResult(null);
    clearPrice();
  };

  const input = marksInput(marks);

  const save = () =>
    execute(async () => {
      const res = await teach({
        variables: {
          batchId,
          fileId: file.id,
          marks: input,
          priceHasTaxes: marks.ITEM_PRICE ? priceHasTaxes : null,
        },
      });
      const payload = res.data?.teachOrderPdfImportFile;
      if (!payload?.status || !payload.data)
        throw new Error(
          payload?.message ?? "Não foi possível aprender com os cliques."
        );
      setResult({ data: payload.data, message: payload.message });
    });

  return {
    steps,
    page,
    setPage,
    pageData,
    pageLoading: query.loading && !pageData,
    pageError,
    retryPage: () => query.refetch(),
    marks,
    current,
    setCurrent: (field: PdfTeachField) => {
      if (!question) setCurrent(field);
    },
    pick,
    question,
    checkingPrice,
    answerPrice,
    redo,
    skip,
    reset,
    canSave: input.length > 0 && !question && !checkingPrice,
    save,
    saving,
    result,
  };
}

export type PdfTeachState = ReturnType<typeof usePdfTeach>;
