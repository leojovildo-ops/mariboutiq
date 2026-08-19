import { prisma } from "@/lib/prisma";
import { getNuvemshopClient } from "./connection";
import type { NuvemshopApiProduct, NuvemshopApiVariant } from "./types";

function extractText(value: string | Record<string, string> | undefined | null): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value.pt ?? value["pt-BR"] ?? value.es ?? value.en ?? Object.values(value)[0] ?? null;
}

const DIACRITICS_REGEX = new RegExp("[\\u0300-\\u036f]", "g");
function normalizeAttributeName(name: string): string {
  return name.normalize("NFD").replace(DIACRITICS_REGEX, "").toLowerCase().trim();
}
const COLOR_ATTRIBUTE_NAMES = new Set(["cor", "color", "colour"]);
const SIZE_ATTRIBUTE_NAMES = new Set(["tamanho", "talle", "size", "tam"]);

/**
 * Extrai cor/tamanho estruturados quando o produto separa esses atributos
 * de forma reconhecível (ex.: attributes ["Cor","Tamanho"]). Quando a loja
 * usa um único atributo livre (ex.: attributes ["Tamanho"], valor "G azul"),
 * cor e tamanho ficam nulos e só o texto completo (variantLabel) é confiável.
 */
function extractVariantAttributes(
  attributeNames: string[],
  variant: NuvemshopApiVariant
): { color: string | null; size: string | null; label: string | null } {
  const values = (variant.values ?? []).map((v) => extractText(v));
  const label = values.filter(Boolean).join(" / ") || null;

  let color: string | null = null;
  let size: string | null = null;
  attributeNames.forEach((rawName, index) => {
    const normalized = normalizeAttributeName(rawName);
    const value = values[index];
    if (!value) return;
    if (COLOR_ATTRIBUTE_NAMES.has(normalized)) color = value;
    else if (SIZE_ATTRIBUTE_NAMES.has(normalized)) size = value;
  });

  return { color, size, label };
}

/** Busca todos os produtos na Nuvemshop e atualiza o cache local (nuvemshop_products/variants). */
export async function refreshNuvemshopCache(): Promise<{ productCount: number; variantCount: number }> {
  const client = await getNuvemshopClient();
  const products = await client.listAllProducts();

  let variantCount = 0;

  for (const product of products) {
    variantCount += await upsertProductCache(product);
  }

  return { productCount: products.length, variantCount };
}

async function upsertProductCache(product: NuvemshopApiProduct): Promise<number> {
  const name = extractText(product.name) ?? `Produto ${product.id}`;
  const category = product.categories?.[0] ? extractText(product.categories[0].name) : null;
  const classification = product.tags ? product.tags.split(",")[0]?.trim() || null : null;
  const mainImage = [...(product.images ?? [])].sort((a, b) => a.position - b.position)[0];
  const mainPhotoUrl = mainImage?.src ?? null;

  const existing = await prisma.nuvemshopProduct.findUnique({
    where: { nuvemshopProductId: String(product.id) }
  });
  const photoChanged = !existing || existing.mainPhotoUrl !== mainPhotoUrl;

  const dbProduct = await prisma.nuvemshopProduct.upsert({
    where: { nuvemshopProductId: String(product.id) },
    update: {
      name,
      active: product.published,
      category,
      classification,
      mainPhotoUrl,
      ...(photoChanged ? { mainPhotoUpdatedAt: mainPhotoUrl ? new Date() : null } : {}),
      lastFetchedAt: new Date()
    },
    create: {
      nuvemshopProductId: String(product.id),
      name,
      active: product.published,
      category,
      classification,
      mainPhotoUrl,
      mainPhotoUpdatedAt: mainPhotoUrl ? new Date() : null
    }
  });

  const attributeNames = (product.attributes ?? []).map((a) => extractText(a) ?? "");

  for (const variant of product.variants ?? []) {
    const { color, size, label } = extractVariantAttributes(attributeNames, variant);
    await prisma.nuvemshopVariant.upsert({
      where: { nuvemshopVariantId: String(variant.id) },
      update: {
        sku: variant.sku,
        stock: variant.stock,
        color,
        size,
        variantLabel: label,
        productId: dbProduct.id,
        lastFetchedAt: new Date()
      },
      create: {
        nuvemshopVariantId: String(variant.id),
        sku: variant.sku,
        stock: variant.stock,
        color,
        size,
        variantLabel: label,
        productId: dbProduct.id
      }
    });
  }

  return product.variants?.length ?? 0;
}

const ELIGIBLE_PRODUCT_WHERE = {
  active: true,
  category: { not: null },
  classification: { not: null }
} as const;

export interface StockComparisonRow {
  sku: string;
  productName: string;
  category: string | null;
  classification: string | null;
  color: string | null;
  size: string | null;
  /// Texto de exibição da variação: "{color} / {size}" quando estruturado,
  /// senão o texto livre que a Nuvemshop retornou (ex.: "G azul").
  variation: string | null;
  physicalQuantity: number | null;
  siteQuantity: number;
  divergent: boolean;
  nuvemshopProductId: string;
  nuvemshopVariantId: string;
}

function formatVariation(color: string | null, size: string | null, label: string | null): string | null {
  if (color && size) return `${color} / ${size}`;
  return color ?? size ?? label;
}

/** Compara estoque físico x estoque no site, só para produtos ativos/elegíveis na Nuvemshop. */
export async function getStockComparison(): Promise<StockComparisonRow[]> {
  const variants = await prisma.nuvemshopVariant.findMany({
    where: { sku: { not: null }, product: ELIGIBLE_PRODUCT_WHERE },
    include: { product: true }
  });

  const skus = variants.map((v) => v.sku!).filter(Boolean);
  const physicalItems = await prisma.physicalStockItem.findMany({ where: { sku: { in: skus } } });
  const physicalBySku = new Map(physicalItems.map((i) => [i.sku, i]));

  return variants
    .filter((v) => v.sku)
    .map((v) => {
      const physical = physicalBySku.get(v.sku!);
      const siteQuantity = v.stock ?? 0;
      const physicalQuantity = physical?.quantity ?? null;
      return {
        sku: v.sku!,
        productName: v.product.name,
        category: v.product.category,
        classification: v.product.classification,
        color: v.color,
        size: v.size,
        variation: formatVariation(v.color, v.size, v.variantLabel),
        physicalQuantity,
        siteQuantity,
        divergent: physicalQuantity === null || physicalQuantity !== siteQuantity,
        nuvemshopProductId: v.product.nuvemshopProductId,
        nuvemshopVariantId: v.nuvemshopVariantId
      };
    });
}

/** SKUs do estoque físico cujo produto correspondente nunca foi ativado (ou está incompleto) na Nuvemshop. */
export async function getNotActivatedPhysicalItems() {
  const eligibleVariants = await prisma.nuvemshopVariant.findMany({
    where: { sku: { not: null }, product: ELIGIBLE_PRODUCT_WHERE },
    select: { sku: true }
  });
  const eligibleSkus = new Set(eligibleVariants.map((v) => v.sku));

  const allPhysical = await prisma.physicalStockItem.findMany({ orderBy: { productName: "asc" } });
  return allPhysical.filter((item) => !eligibleSkus.has(item.sku));
}

export interface PhotoSyncRow {
  sku: string;
  productName: string;
  physicalPhotoUrl: string;
  sitePhotoUrl: string | null;
  status: "MISSING" | "OUTDATED";
  nuvemshopProductId: string;
}

/** Produtos ativos/elegíveis no site sem foto, ou com foto física mais recente que a enviada. */
export async function getPhotoSyncList(): Promise<PhotoSyncRow[]> {
  const eligibleProducts = await prisma.nuvemshopProduct.findMany({
    where: ELIGIBLE_PRODUCT_WHERE,
    include: { variants: true }
  });

  const skus = eligibleProducts
    .map((p) => p.variants.find((v) => v.sku)?.sku)
    .filter((sku): sku is string => Boolean(sku));

  const physicalPhotos = await prisma.physicalPhotoItem.findMany({ where: { sku: { in: skus } } });
  const photoBySku = new Map(physicalPhotos.map((p) => [p.sku, p]));

  const rows: PhotoSyncRow[] = [];
  for (const product of eligibleProducts) {
    const sku = product.variants.find((v) => v.sku)?.sku;
    if (!sku) continue;

    const physicalPhoto = photoBySku.get(sku);
    if (!physicalPhoto) continue;

    if (!product.mainPhotoUrl) {
      rows.push({ sku, productName: product.name, physicalPhotoUrl: physicalPhoto.photoUrl, sitePhotoUrl: null, status: "MISSING", nuvemshopProductId: product.nuvemshopProductId });
    } else if (!physicalPhoto.syncedAt || physicalPhoto.updatedAt > physicalPhoto.syncedAt) {
      rows.push({ sku, productName: product.name, physicalPhotoUrl: physicalPhoto.photoUrl, sitePhotoUrl: product.mainPhotoUrl, status: "OUTDATED", nuvemshopProductId: product.nuvemshopProductId });
    }
  }

  return rows;
}

interface SyncOutcome {
  sku: string;
  success: boolean;
  message: string;
}

async function logSync(params: {
  type: "STOCK" | "PHOTO";
  scope: "SINGLE" | "BATCH" | "AUTO";
  status: "SUCCESS" | "ERROR";
  sku?: string;
  productName?: string;
  message: string;
  errorDetail?: string;
  userId?: string;
}) {
  const log = await prisma.syncLog.create({ data: params });

  if (params.status === "ERROR") {
    await prisma.alert.create({
      data: {
        type: params.type === "STOCK" ? "STOCK_SYNC_FAILED" : "PHOTO_SYNC_FAILED",
        sku: params.sku,
        productName: params.productName,
        message: params.errorDetail ?? params.message,
        syncLogId: log.id
      }
    });
  }

  return log;
}

/** Força a sincronização de estoque (físico -> site) para uma lista de SKUs elegíveis. */
export async function forceSyncStock(skus: string[], userId: string): Promise<SyncOutcome[]> {
  const client = await getNuvemshopClient();
  const rows = await getStockComparison();
  const rowBySku = new Map(rows.map((r) => [r.sku, r]));
  const scope = skus.length > 1 ? "BATCH" : "SINGLE";
  const outcomes: SyncOutcome[] = [];

  for (const sku of skus) {
    const row = rowBySku.get(sku);
    if (!row || row.physicalQuantity === null) {
      const message = `SKU ${sku} não encontrado na comparação de estoque elegível.`;
      await logSync({ type: "STOCK", scope, status: "ERROR", sku, message, errorDetail: message, userId });
      outcomes.push({ sku, success: false, message });
      continue;
    }

    try {
      await client.updateVariantStock(row.nuvemshopProductId, row.nuvemshopVariantId, row.physicalQuantity);
      await prisma.nuvemshopVariant.update({
        where: { nuvemshopVariantId: row.nuvemshopVariantId },
        data: { stock: row.physicalQuantity }
      });
      const message = `Estoque de ${row.productName} (${sku}) atualizado para ${row.physicalQuantity}.`;
      await logSync({ type: "STOCK", scope, status: "SUCCESS", sku, productName: row.productName, message, userId });
      outcomes.push({ sku, success: true, message });
    } catch (error) {
      const message = `Falha ao sincronizar estoque de ${row.productName} (${sku}).`;
      const errorDetail = error instanceof Error ? error.message : String(error);
      await logSync({ type: "STOCK", scope, status: "ERROR", sku, productName: row.productName, message, errorDetail, userId });
      outcomes.push({ sku, success: false, message: errorDetail });
    }
  }

  return outcomes;
}

/** Reenvia a foto do estoque físico para o produto correspondente na Nuvemshop. */
export async function forceSyncPhotos(skus: string[], userId: string): Promise<SyncOutcome[]> {
  const client = await getNuvemshopClient();
  const rows = await getPhotoSyncList();
  const rowBySku = new Map(rows.map((r) => [r.sku, r]));
  const scope = skus.length > 1 ? "BATCH" : "SINGLE";
  const outcomes: SyncOutcome[] = [];

  for (const sku of skus) {
    const row = rowBySku.get(sku);
    if (!row) {
      const message = `SKU ${sku} não encontrado na lista de fotos pendentes.`;
      await logSync({ type: "PHOTO", scope, status: "ERROR", sku, message, errorDetail: message, userId });
      outcomes.push({ sku, success: false, message });
      continue;
    }

    try {
      await client.addProductImageFromUrl(row.nuvemshopProductId, row.physicalPhotoUrl);
      await prisma.physicalPhotoItem.update({ where: { sku }, data: { syncedAt: new Date() } });
      const message = `Foto de ${row.productName} (${sku}) reenviada para a Nuvemshop.`;
      await logSync({ type: "PHOTO", scope, status: "SUCCESS", sku, productName: row.productName, message, userId });
      outcomes.push({ sku, success: true, message });
    } catch (error) {
      const message = `Falha ao reenviar foto de ${row.productName} (${sku}).`;
      const errorDetail = error instanceof Error ? error.message : String(error);
      await logSync({ type: "PHOTO", scope, status: "ERROR", sku, productName: row.productName, message, errorDetail, userId });
      outcomes.push({ sku, success: false, message: errorDetail });
    }
  }

  return outcomes;
}
