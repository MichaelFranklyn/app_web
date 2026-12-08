/** Tipos MIME que aparecem no `accept` e o nome que a pessoa reconhece. */
const MIME_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "application/xml": "XML",
  "text/xml": "XML",
  "text/csv": "CSV",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WEBP",
};

/**
 * O `accept` do input em nomes de formato: ".pdf,application/pdf" vira "PDF",
 * ".xlsx,.xls,.csv" vira "XLSX, XLS, CSV". Quem lê não conhece tipo MIME, e a
 * extensão repetida pelo MIME aparece uma vez só.
 */
export function acceptLabel(accept: string): string {
  const labels = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .map((token) => {
      if (token.startsWith(".")) return token.slice(1).toUpperCase();
      if (MIME_LABELS[token]) return MIME_LABELS[token];
      if (token.endsWith("/*")) return null;
      return token.split("/").pop()?.toUpperCase() ?? null;
    })
    .filter((label): label is string => !!label);
  return [...new Set(labels)].join(", ");
}
