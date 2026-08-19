import Papa from "papaparse";
import * as XLSX from "xlsx";

/** Lê um arquivo CSV ou Excel (.xlsx/.xls) e devolve linhas como objetos { cabecalho: valor }. */
export function parseSpreadsheet(buffer: Buffer, fileName: string): Record<string, string>[] {
  const isCsv = fileName.toLowerCase().endsWith(".csv");

  if (isCsv) {
    const text = buffer.toString("utf-8");
    const result = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim()
    });
    return result.data;
  }

  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: "" });
}

/** Busca o valor de uma linha testando várias grafias possíveis de cabeçalho. */
export function pickColumn(row: Record<string, string>, candidates: string[]): string | undefined {
  const normalizedRow = new Map(
    Object.entries(row).map(([key, value]) => [normalizeHeader(key), value])
  );
  for (const candidate of candidates) {
    const value = normalizedRow.get(normalizeHeader(candidate));
    if (value !== undefined && String(value).trim() !== "") return String(value).trim();
  }
  return undefined;
}

const DIACRITICS_REGEX = new RegExp("[\\u0300-\\u036f]", "g");

function normalizeHeader(header: string): string {
  return header
    .normalize("NFD")
    .replace(DIACRITICS_REGEX, "")
    .toLowerCase()
    .trim();
}
