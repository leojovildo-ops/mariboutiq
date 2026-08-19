import { prisma } from "@/lib/prisma";
import type { ImportContext, PhotoDataSource, StockDataSource } from "./types";
import { FileStockSource } from "./fileStockSource";
import { FilePhotoSource } from "./filePhotoSource";

// Fonte ativa hoje: upload manual de planilha. Quando a API do SISloja for
// confirmada, troque estas duas linhas por uma implementação que busca os
// dados diretamente da API (ex.: `new SislojaApiStockSource()`) — o restante
// do sistema (banco, telas, dashboard) não precisa mudar.
const activeStockSource: StockDataSource = new FileStockSource();
const activePhotoSource: PhotoDataSource = new FilePhotoSource();

export async function importStockFromFile(context: ImportContext, importedById: string) {
  const { rows, errors } = await activeStockSource.fetchStockRows(context);

  for (const row of rows) {
    await prisma.physicalStockItem.upsert({
      where: { sku: row.sku },
      update: {
        productName: row.productName,
        quantity: row.quantity,
        category: row.category,
        classification: row.classification,
        color: row.color,
        size: row.size
      },
      create: {
        sku: row.sku,
        productName: row.productName,
        quantity: row.quantity,
        category: row.category,
        classification: row.classification,
        color: row.color,
        size: row.size
      }
    });
  }

  return prisma.importBatch.create({
    data: {
      type: "STOCK",
      source: activeStockSource.id === "manual-file" ? "MANUAL_FILE" : activeStockSource.id,
      fileName: context.file?.fileName,
      rowCount: rows.length + errors.length,
      successCount: rows.length,
      errorCount: errors.length,
      status: errors.length === 0 ? "SUCCESS" : rows.length > 0 ? "PARTIAL" : "ERROR",
      errorDetail: errors.length > 0 ? errors.join("\n") : null,
      importedById
    }
  });
}

export async function importPhotosFromFile(context: ImportContext, importedById: string) {
  const { rows, errors } = await activePhotoSource.fetchPhotoRows(context);

  for (const row of rows) {
    await prisma.physicalPhotoItem.upsert({
      where: { sku: row.sku },
      update: { photoUrl: row.photoUrl, photoUpdatedAt: new Date() },
      create: { sku: row.sku, photoUrl: row.photoUrl }
    });
  }

  return prisma.importBatch.create({
    data: {
      type: "PHOTOS",
      source: activePhotoSource.id === "manual-file" ? "MANUAL_FILE" : activePhotoSource.id,
      fileName: context.file?.fileName,
      rowCount: rows.length + errors.length,
      successCount: rows.length,
      errorCount: errors.length,
      status: errors.length === 0 ? "SUCCESS" : rows.length > 0 ? "PARTIAL" : "ERROR",
      errorDetail: errors.length > 0 ? errors.join("\n") : null,
      importedById
    }
  });
}
