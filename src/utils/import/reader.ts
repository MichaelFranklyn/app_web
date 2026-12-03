import { parseCSV } from "@/utils/format/csv";

export type SheetMatrix = string[][];

export interface SheetData {
  headers: string[];
  rows: string[][];
  /**
   * Linhas de uma seção da planilha com OUTRO cabeçalho (ex.: "condições
   * especiais" com menos colunas). Lidas com o cabeçalho principal, os valores
   * cairiam nas colunas erradas — por isso não entram em `rows`.
   */
  offLayoutRows?: string[][];
}

/** Arquivo aberto com todas as abas convertidas em matrizes de células. */
export interface WorkbookData {
  sheetNames: string[];
  sheets: Record<string, SheetMatrix>;
}

/**
 * Lê o arquivo inteiro (CSV ou Excel .xlsx/.xls) com TODAS as abas — planilhas
 * reais de fábrica misturam formulário de pedido, ajustes e a tabela de preço
 * em abas diferentes; quem escolhe a aba é a UI. CSV vira uma aba única.
 * O Excel é carregado sob demanda (import dinâmico do SheetJS) para não pesar
 * o bundle de quem só usa CSV.
 *
 * Não assume onde está o cabeçalho — planilhas reais de fábrica costumam ter
 * linhas de título/logo antes dele. Quem escolhe a linha do cabeçalho é a UI.
 */
export const readWorkbook = async (file: File): Promise<WorkbookData> => {
  const name = file.name.toLowerCase();
  const isCsv = name.endsWith(".csv") || file.type === "text/csv";

  if (isCsv) {
    const matrix = dropEmptyRows(parseCSV(await file.text()));
    return { sheetNames: ["CSV"], sheets: { CSV: matrix } };
  }

  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheets: Record<string, SheetMatrix> = {};
  for (const sheetName of workbook.SheetNames) {
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(
      workbook.Sheets[sheetName],
      {
        header: 1,
        blankrows: false,
        raw: false,
        defval: "",
        // Data sem formato próprio sai em ISO, e não no "m/d/yy" americano
        // padrão do SheetJS — em planilha brasileira, "5/4/26" seria lido
        // como 4 de maio por uns e 5 de abril por outros.
        dateNF: "yyyy-mm-dd",
      }
    );
    sheets[sheetName] = dropEmptyRows(
      matrix.map((row) => row.map((cell) => String(cell ?? "")))
    );
  }

  return { sheetNames: workbook.SheetNames, sheets };
};

/** A aba com mais linhas é quase sempre a tabela de preço (vs. formulário/ajustes). */
export const guessBestSheet = (workbook: WorkbookData): string | null => {
  let best: string | null = null;
  let bestRows = 0;
  for (const name of workbook.sheetNames) {
    const rows = workbook.sheets[name]?.length ?? 0;
    if (rows > bestRows) {
      bestRows = rows;
      best = name;
    }
  }
  return best;
};

/** Compat: lê só a primeira aba (fluxos que não têm seletor de aba). */
export const readSpreadsheet = async (file: File): Promise<SheetMatrix> => {
  const workbook = await readWorkbook(file);
  return workbook.sheets[workbook.sheetNames[0]] ?? [];
};

const dropEmptyRows = (matrix: string[][]): SheetMatrix =>
  matrix.filter((row) => row.some((cell) => String(cell).trim() !== ""));

/** Palpite do cabeçalho: a linha com mais células preenchidas entre as primeiras. */
export const guessHeaderRow = (matrix: SheetMatrix): number => {
  const limit = Math.min(matrix.length, 15);
  let best = 0;
  let bestCount = -1;
  for (let i = 0; i < limit; i++) {
    const count = matrix[i].filter((cell) => cell.trim() !== "").length;
    if (count > bestCount) {
      bestCount = count;
      best = i;
    }
  }
  return best;
};

const cleanCell = (cell: string): string => cell.replace(/\s+/g, " ").trim();

const normCell = (cell: string): string => cleanCell(cell).toLowerCase();

type HeaderMatch = "same" | "other" | null;

/**
 * Compara a linha com o cabeçalho escolhido. "same": é o próprio cabeçalho
 * repetido (planilhas de fábrica o repetem a cada categoria). "other": parece
 * um cabeçalho (a maioria das células coincide com o principal na mesma
 * posição), mas com colunas diferentes — começa outra seção. Linha de dados
 * nunca coincide em 2+ posições com os títulos das colunas.
 */
const matchHeader = (row: string[], headers: string[]): HeaderMatch => {
  const norm = headers.map((h) => h.toLowerCase());
  const filled = row.flatMap((cell, i) => (normCell(cell) !== "" ? [i] : []));
  const hits = filled.filter((i) => normCell(row[i]) === norm[i]).length;
  if (hits < 2 || hits * 2 < filled.length) return null;
  const headerFilled = norm.filter((h) => h !== "").length;
  // Todas as colunas do principal presentes = o mesmo cabeçalho (uma célula a
  // mais, como o rótulo da categoria na margem, não muda isso).
  return hits === headerFilled ? "same" : "other";
};

/**
 * Separa a matriz em cabeçalho + linhas de dados a partir da linha escolhida.
 * Cabeçalho repetido no meio dos dados é descartado; uma seção com cabeçalho
 * diferente vai para `offLayoutRows` até o cabeçalho principal reaparecer.
 */
export const splitAt = (
  matrix: SheetMatrix,
  headerIndex: number
): SheetData => {
  const headers = (matrix[headerIndex] ?? []).map(cleanCell);
  const rows: string[][] = [];
  const offLayoutRows: string[][] = [];
  let offLayout = false;
  for (const row of matrix.slice(headerIndex + 1)) {
    if (!row.some((cell) => cell.trim() !== "")) continue;
    const match = matchHeader(row, headers);
    if (match) {
      offLayout = match === "other";
      continue;
    }
    (offLayout ? offLayoutRows : rows).push(row);
  }
  return { headers, rows, offLayoutRows };
};
