import { useMutation } from "@apollo/client/react";
import { useFileUpload } from "@/services/upload";
import { useMemo, useState } from "react";

import { SelectOption } from "@/components/Input";
import { useToast } from "@/components/Toast";
import { toIsoDate } from "@/utils/format/date";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { distinctValues } from "@/utils/import/columns";
import {
  guessBestSheet,
  readWorkbook,
  SheetMatrix,
  splitAt,
  WorkbookData,
} from "@/utils/import/reader";

import {
  autoGuessMapping,
  isMappingComplete,
} from "../../../../_shared/productImportMapping";
import { useCompanyFactoryNode } from "../../../../../../_shared/orderItemCatalog";
import { buildImportInput, canImport, PRICE_REQUIRED_FIELDS } from "./build";
import { EXTRACT_PRICE_LIST_FILE_MUTATION } from "./gql";
import {
  ActivePriceList,
  ImportPriceListResult,
} from "../../../_shared/interface";
import { useRunPriceListImport } from "../../../_shared/useRunPriceListImport";
import { pickPreviewRows } from "./preview";
import { isPriceListConfig, PriceListTemplateConfig } from "./templateConfig";
import { useListDetails } from "./useListDetails";
import { useMappingState } from "./useMappingState";
import { usePriceListCatalog } from "./usePriceListCatalog";
import { usePriceListTemplate } from "./usePriceListTemplate";
import { guessColumns, nameTiersByHeader } from "./wizardGuess";

export interface PriceListImportWizardProps {
  companyFactoryId: string;
  factoryId: string;
  /** Tabelas vigentes da fábrica: com alguma, o último passo pergunta se a
   *  planilha substitui a tabela ou traz os preços de outro grupo de clientes. */
  activeLists?: ActivePriceList[];
}

// Usa os componentes de data LOCAIS (via toIsoDate), não `toISOString().slice`,
// que converte para UTC e desloca o dia num fuso como o BRT (off-by-one).
const toIso = (date: Date | null): string => toIsoDate(date);

export function useImportPriceListWizard({
  companyFactoryId,
  factoryId,
  activeLists = [],
}: PriceListImportWizardProps) {
  const uploadFile = useFileUpload();
  const [step, setStep] = useState(0);

  // Fábrica que cobra IPI no pedido: a coluna de IPI da planilha continua sendo
  // importada (vira imposto do produto e alimenta o item do pedido), mas não
  // entra no preço da tabela. O passo de impostos explica isso.
  const ipiInOrder =
    useCompanyFactoryNode(true, factoryId)?.ipiInOrder ?? false;

  const [file, setFile] = useState<File[]>([]);
  const [workbook, setWorkbook] = useState<WorkbookData | null>(null);
  const [sheetName, setSheetName] = useState<string | null>(null);
  const [headerIndex, setHeaderIndex] = useState(0);
  const [result, setResult] = useState<ImportPriceListResult | null>(null);
  // PDF é lido no backend (pdfplumber) e tabelas grandes demoram; sinaliza o
  // processamento para o usuário não achar que travou.
  const [extracting, setExtracting] = useState(false);
  // Descrições das linhas com cara de produto que o leitor de PDF não conseguiu
  // ler (código embaralhado por texto sobreposto) — listamos para o usuário achar.
  const [unreadable, setUnreadable] = useState<string[]>([]);
  // Linhas da planilha que ficaram de fora da importação (sem código/descrição)
  // — guardadas com identidade para listar no resultado.
  const [skipped, setSkipped] = useState<
    { sku: string; name: string; reason: string }[]
  >([]);
  // Produtos importados com múltiplo assumido = 1 (planilha não trazia) — avisamos
  // para o usuário revisar e ajustar depois.
  const [defaultedPack, setDefaultedPack] = useState<
    { sku: string; name: string }[]
  >([]);

  const { toast } = useToast();
  const [extractPdf] = useMutation<{
    extractPriceListFile: {
      status: boolean;
      message: string;
      data: { rows: string[][]; unreadableRows: string[] | null } | null;
    };
  }>(EXTRACT_PRICE_LIST_FILE_MUTATION);

  const [templateApplied, setTemplateApplied] = useState(false);
  const { execute, isLoading: isBusy } = useAsyncAction();
  const { runImport, isImporting } = useRunPriceListImport();
  const isLoading = isBusy || isImporting;

  const matrix = useMemo<SheetMatrix | null>(
    () => (workbook && sheetName ? (workbook.sheets[sheetName] ?? null) : null),
    [workbook, sheetName]
  );

  const parsedSheet = useMemo(
    () => (matrix ? splitAt(matrix, headerIndex) : null),
    [matrix, headerIndex]
  );
  const rows = useMemo(() => parsedSheet?.rows ?? [], [parsedSheet]);

  // Domínio de mapeamento (colunas → produto/nível/impostos) e metadados da lista
  // separados em sub-hooks; o orquestrador só cuida da grade e da execução.
  const {
    mapping,
    setMapping,
    tierColumns,
    setTierColumns,
    ipiChoice,
    handleIpiChoice,
    ipiAsFraction,
    setIpiAsFraction,
    ncmChoice,
    setNcmChoice,
    taxColumns,
    setTaxColumns,
    stMva,
    handleStMvaChange,
    taxesAsFraction,
    setTaxesAsFraction,
    pricesPerUnit,
    setPricesPerUnit,
    applyGuess: applyMappingGuess,
    applyConfig: applyMappingConfig,
  } = useMappingState(rows);

  const {
    listName,
    setListName,
    region,
    setRegion,
    validFrom,
    setValidFrom,
    validUntil,
    setValidUntil,
    mode: chosenMode,
    setMode,
    targetListId: chosenTargetId,
    setTargetListId,
  } = useListDetails();

  // Sem tabela vigente não há onde acrescentar um grupo: a planilha é tabela
  // nova. Com uma vigente só, ela já é o destino — nada a escolher.
  const mode = activeLists.length > 0 ? chosenMode : "replace";
  const targetList =
    activeLists.find((l) => l.id === chosenTargetId) ??
    (activeLists.length === 1 ? activeLists[0] : null);
  const addToPriceListId = mode === "group" ? (targetList?.id ?? null) : null;

  const distinctUnits = useMemo(
    () => distinctValues(rows, mapping.unit),
    [rows, mapping.unit]
  );
  const distinctPacks = useMemo(
    () => distinctValues(rows, mapping.unitLabel),
    [rows, mapping.unitLabel]
  );

  // Catálogo do sistema (unidades/embalagens) + reconciliação com a planilha.
  const {
    unitLabels,
    packLabels,
    unitRecon,
    setUnitFinal,
    packRecon,
    setPackFinal,
  } = usePriceListCatalog({ matrix, distinctUnits, distinctPacks });

  // Estado de mapeamento atual do wizard = config do modelo (sem nome/vigência).
  const templateConfig: PriceListTemplateConfig = {
    headerIndex,
    mapping,
    tierColumns,
    ipiChoice,
    ipiAsFraction,
    ncmChoice,
    taxColumns,
    stMva,
    pricesPerUnit,
    taxesAsFraction,
  };
  const {
    activeTemplate,
    autoCreateTemplate,
    handleSaveTemplate,
    canSaveTemplateNow,
  } = usePriceListTemplate({
    factoryId,
    file,
    config: templateConfig,
    execute,
  });

  const headerOptions: SelectOption[] = useMemo(() => {
    if (!matrix) return [];
    return matrix.slice(0, 12).map((row, index) => {
      const preview = row
        .filter((c) => c.trim())
        .slice(0, 4)
        .join(", ");
      return {
        value: String(index),
        label: `Linha ${index + 1}: ${preview || "(vazia)"}`,
      };
    });
  }, [matrix]);

  const sheetOptions: SelectOption[] = useMemo(
    () =>
      workbook?.sheetNames.map((name) => ({
        value: name,
        label: `${name} (${workbook.sheets[name]?.length ?? 0} linhas)`,
      })) ?? [],
    [workbook]
  );

  const buildArgs = {
    companyFactoryId,
    data: parsedSheet ?? { headers: [], rows: [] },
    mapping,
    unitRecon,
    labelRecon: packRecon,
    tierColumns,
    ipiChoice,
    ncmChoice,
    taxColumns,
    stMva,
    // Outro grupo: o backend ignora nome/vigência, mas o contrato os exige.
    listName: addToPriceListId ? (targetList?.name ?? "") : listName,
    region,
    validFrom: addToPriceListId ? toIso(new Date()) : toIso(validFrom),
    validUntil: toIso(validUntil) || null,
    addToPriceListId,
    pricesPerUnit,
    ipiAsFraction,
    taxesAsFraction,
  };

  const applyHeader = (source: SheetMatrix, index: number) => {
    setHeaderIndex(index);
    setMapping(autoGuessMapping(splitAt(source, index).headers));
  };

  // Re-executa os palpites (cabeçalho, IPI, NCM, ST) sobre a aba escolhida —
  // usado tanto no upload quanto na troca de aba.
  const applySheet = (parsed: SheetMatrix) => {
    const guessed = guessColumns(parsed);
    applyHeader(parsed, guessed.headerIndex);
    // Em outro grupo de clientes o nome É o grupo: "Preço" não serve, a pessoa
    // digita. Em tabela nova, o título da coluna já é um bom nome.
    applyMappingGuess(
      mode === "group"
        ? guessed
        : {
            ...guessed,
            tierColumns: nameTiersByHeader(
              guessed.tierColumns,
              splitAt(parsed, guessed.headerIndex).headers
            ),
          }
    );
  };

  // Aplica o mapeamento salvo no modelo da fábrica (em vez dos palpites).
  const applyTemplateConfig = (cfg: PriceListTemplateConfig) => {
    setHeaderIndex(cfg.headerIndex ?? 0);
    applyMappingConfig(cfg);
  };

  // Após carregar a grade: se a fábrica tem modelo salvo, aplica-o; senão adivinha.
  const applyGrid = (rows: SheetMatrix) => {
    if (activeTemplate && isPriceListConfig(activeTemplate.config)) {
      applyTemplateConfig(activeTemplate.config);
      setTemplateApplied(true);
    } else {
      applySheet(rows);
      setTemplateApplied(false);
    }
  };

  const handleSheetChange = (name: string) => {
    if (!workbook || name === sheetName) return;
    setSheetName(name);
    applySheet(workbook.sheets[name] ?? []);
  };

  const handleFiles = async (files: File[]) => {
    setResult(null);
    setUnreadable([]);
    setSkipped([]);
    setDefaultedPack([]);
    setFile(files);
    const selected = files[0];
    if (!selected) {
      setWorkbook(null);
      setSheetName(null);
      return;
    }
    setExtracting(true);
    try {
      const isPdf = /\.pdf$/i.test(selected.name);
      if (isPdf) {
        // PDF: a grade é extraída no backend (pdfplumber) e embrulhada como uma
        // "planilha" de aba única — o resto do fluxo (cabeçalho/colunas) é igual.
        // Envio direto à API, que já lê a grade durante o envio: o PDF de
        // tabela passa fácil do limite de corpo e de tempo do BFF.
        const fileRef = await uploadFile(selected, "PRICE_LIST_PDF");
        const res = await extractPdf({
          variables: { input: { fileName: selected.name, fileRef } },
        });
        const payload = res.data?.extractPriceListFile;
        if (!payload?.status || !payload.data) {
          throw new Error(payload?.message ?? "Não foi possível ler o PDF.");
        }
        const pdfRows = payload.data.rows;
        setUnreadable(payload.data.unreadableRows ?? []);
        const wrapped: WorkbookData = {
          sheetNames: ["PDF"],
          sheets: { PDF: pdfRows },
        };
        setWorkbook(wrapped);
        setSheetName("PDF");
        applyGrid(pdfRows);
        if (!listName) setListName(selected.name.replace(/\.pdf$/i, ""));
        setStep(1);
        return;
      }
      const parsed = await readWorkbook(selected);
      // Pré-seleciona a aba com mais linhas — nas planilhas reais, a tabela de
      // preço (ex.: aba "Base") convive com formulário de pedido e ajustes.
      const best = guessBestSheet(parsed);
      if (!best) throw new Error("A planilha está vazia.");
      setWorkbook(parsed);
      setSheetName(best);
      applyGrid(parsed.sheets[best] ?? []);
      if (!listName)
        setListName(selected.name.replace(/\.(csv|xlsx|xls)$/i, ""));
      // Leva direto para a conferência da leitura, que explica o que aconteceu.
      setStep(1);
    } catch (error) {
      setWorkbook(null);
      setSheetName(null);
      toast({
        variant: "error",
        title: "Erro",
        description:
          error instanceof Error
            ? error.message
            : "Não foi possível ler a planilha.",
      });
    } finally {
      setExtracting(false);
    }
  };

  // Pré-monta o payload para validar e exibir linhas ignoradas antes do envio.
  const importPreview = parsedSheet ? buildImportInput(buildArgs) : null;
  const importableRows = importPreview?.input.rows.length ?? 0;
  // Produtos reais da planilha como ficarão gravados (preço por embalagem).
  // Não espera o nome do preço: basta a coluna para a pessoa conferir o valor.
  const hasUnnamedTier = tierColumns.some(
    (t) => t.columnIndex !== null && !t.tierName.trim()
  );
  const previewInput =
    parsedSheet && hasUnnamedTier
      ? buildImportInput({
          ...buildArgs,
          tierColumns: nameTiersByHeader(tierColumns, parsedSheet.headers),
        }).input
      : importPreview?.input;
  const previewRows = pickPreviewRows(previewInput?.rows ?? []);
  // Tabela que deixa de valer ao importar uma tabela nova (mesma região).
  const replacedList =
    activeLists.find((l) => l.region === region.trim()) ?? null;
  const skippedRows = importPreview?.skippedRows ?? 0;
  const defaultedCount = importPreview?.defaultedPack.length ?? 0;

  const validTiersCount = tierColumns.filter(
    (t) => t.columnIndex !== null && t.tierName.trim()
  ).length;
  const validTaxesCount = taxColumns.filter(
    (t) => t.columnIndex !== null && t.taxName.trim()
  ).length;
  const stepValid = [
    Boolean(parsedSheet && rows.length > 0), // Planilha: arquivo lido
    Boolean(parsedSheet && rows.length > 0), // Leitura: aba/cabeçalho com dados
    isMappingComplete(mapping, PRICE_REQUIRED_FIELDS),
    validTiersCount > 0,
    true, // Impostos: tudo opcional
    canImport(buildArgs) &&
      importableRows > 0 &&
      (mode === "replace" || addToPriceListId !== null),
    true, // Resultado: só leitura
  ];

  const handleImport = async () => {
    // Monta uma vez: o input vai pro backend e a lista de descartadas fica para
    // o resultado mostrar quais linhas não subiram.
    const built = buildImportInput(buildArgs);
    await runImport(built.input, (imported) => {
      setResult(imported);
      setSkipped(built.skipped);
      setDefaultedPack(built.defaultedPack);
      setStep(6);
      // 1ª importação desta fábrica: guarda o mapeamento como modelo.
      void autoCreateTemplate();
    });
  };

  const headers = parsedSheet?.headers ?? [];

  return {
    // Máquina de estado + chrome do wizard (estado observável).
    step,
    setStep,
    stepValid,
    isLoading,
    result,
    // Planilha lida e ainda não importada: sair agora joga o trabalho fora.
    isDirty: Boolean(matrix) && !result,
    handleImport,
    // Modelo da fábrica (salvar/atualizar mapeamento).
    template: {
      activeTemplate,
      canSaveTemplateNow,
      handleSaveTemplate,
    },

    // Bundles de props por Step — espelham 1:1 os props de cada componente
    // Step*, que ficam intactos: a página faz `<StepX {...w.xStep} />`. Os passos
    // que dependem da grade ficam `null` até ela existir (a página gateia no
    // próprio bundle), o que estreita os tipos (matrix/data não-nulos aqui).
    sheetStep: {
      file,
      extracting,
      onFiles: handleFiles,
      ready: Boolean(matrix && parsedSheet),
      templateApplied,
      activeLists,
      mode,
      setMode,
    },
    readingStep:
      matrix && parsedSheet
        ? {
            matrix,
            data: parsedSheet,
            workbook,
            sheetName,
            sheetOptions,
            onSheetChange: handleSheetChange,
            headerOptions,
            headerIndex,
            applyHeader,
            unreadable,
          }
        : null,
    productStep: parsedSheet
      ? {
          headers,
          rows,
          mapping,
          setMapping,
          ncmChoice,
          setNcmChoice,
          distinctUnits,
          distinctPacks,
          unitLabels,
          packLabels,
          unitRecon,
          setUnitFinal,
          packRecon,
          setPackFinal,
        }
      : null,
    pricesStep: parsedSheet
      ? {
          headers,
          rows,
          mode,
          tierColumns,
          setTierColumns,
          pricesPerUnit,
          setPricesPerUnit,
          previewRows,
        }
      : null,
    taxesStep: parsedSheet
      ? {
          headers,
          rows,
          ipiInOrder,
          ipiChoice,
          onIpiChoice: handleIpiChoice,
          ipiAsFraction,
          setIpiAsFraction,
          taxColumns,
          setTaxColumns,
          validTaxesCount,
          stMva,
          onStMvaChange: handleStMvaChange,
          taxesAsFraction,
          setTaxesAsFraction,
        }
      : null,
    detailsStep: {
      activeLists,
      mode,
      setMode,
      targetListId: targetList?.id ?? null,
      setTargetListId,
      tierColumns,
      setTierColumns,
      listName,
      setListName,
      region,
      setRegion,
      validFrom,
      setValidFrom,
      validUntil,
      setValidUntil,
      isLoading,
      skippedRows,
      importableRows,
      defaultedCount,
      previewRows,
      pricesPerUnit,
      replacedList,
    },
    resultStep: result
      ? {
          result,
          skipped,
          unreadable,
          defaultedPack,
        }
      : null,
  };
}
