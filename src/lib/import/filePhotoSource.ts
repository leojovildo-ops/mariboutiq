import type { ImportContext, ParsedImportResult, PhotoDataSource, PhotoSourceRow } from "./types";
import { parseSpreadsheet, pickColumn } from "./parseSpreadsheet";

/**
 * Fonte de fotos do estoque físico via upload manual de planilha (CSV/Excel)
 * com uma coluna de SKU e uma coluna de URL da foto.
 * Colunas aceitas:
 *  - SKU: "sku", "codigo", "código"
 *  - Foto: "foto", "foto_url", "url", "url_foto", "imagem"
 */
export class FilePhotoSource implements PhotoDataSource {
  id = "manual-file";

  async fetchPhotoRows(context: ImportContext): Promise<ParsedImportResult<PhotoSourceRow>> {
    if (!context.file) {
      return { rows: [], errors: ["Nenhum arquivo enviado."] };
    }

    const rawRows = parseSpreadsheet(context.file.buffer, context.file.fileName);
    const rows: PhotoSourceRow[] = [];
    const errors: string[] = [];

    rawRows.forEach((raw, index) => {
      const line = index + 2;
      const sku = pickColumn(raw, ["sku", "codigo", "código"]);
      const photoUrl = pickColumn(raw, ["foto", "foto_url", "url", "url_foto", "imagem"]);

      if (!sku) {
        errors.push(`Linha ${line}: SKU não encontrado.`);
        return;
      }
      if (!photoUrl) {
        errors.push(`Linha ${line}: URL da foto não encontrada.`);
        return;
      }

      rows.push({ sku: sku.trim(), photoUrl: photoUrl.trim() });
    });

    return { rows, errors };
  }
}
