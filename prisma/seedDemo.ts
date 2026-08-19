// Popula o banco com dados FICTÍCIOS para demonstração/testes das telas,
// sem depender de uma conexão real com a Nuvemshop ou de uma planilha do
// SISloja. Roda por cima do `npm run seed` (que cria o usuário Admin).
//
// Para limpar e voltar ao estado real, rode: npm run seed:demo:clear
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const daysAgo = (days: number, hours = 0) => new Date(Date.now() - (days * 24 + hours) * 60 * 60 * 1000);
const photo = (seed: string) => `https://picsum.photos/seed/${seed}/800/800`;

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } });
  if (!admin) {
    throw new Error("Nenhum Administrador encontrado. Rode `npm run seed` antes do seed de demonstração.");
  }

  console.log("Limpando dados fictícios anteriores...");
  await prisma.alert.deleteMany({});
  await prisma.syncLog.deleteMany({});
  await prisma.nuvemshopProduct.deleteMany({}); // cascade apaga as variants
  await prisma.physicalPhotoItem.deleteMany({});
  await prisma.physicalStockItem.deleteMany({});
  await prisma.importBatch.deleteMany({});

  console.log("Criando lotes de importação fictícios...");
  const stockBatch = await prisma.importBatch.create({
    data: {
      type: "STOCK",
      source: "MANUAL_FILE",
      fileName: "estoque_fisico_demo.xlsx",
      rowCount: 15,
      successCount: 15,
      errorCount: 0,
      status: "SUCCESS",
      importedById: admin.id,
      createdAt: daysAgo(2)
    }
  });
  await prisma.importBatch.create({
    data: {
      type: "PHOTOS",
      source: "MANUAL_FILE",
      fileName: "fotos_produtos_demo.csv",
      rowCount: 6,
      successCount: 5,
      errorCount: 1,
      status: "PARTIAL",
      errorDetail: "Linha 4: URL da foto não encontrada.",
      importedById: admin.id,
      createdAt: daysAgo(1)
    }
  });

  console.log("Criando estoque físico fictício...");
  type StockRow = {
    sku: string;
    productName: string;
    quantity: number;
    category: string;
    classification: string;
  };
  const physicalRows: StockRow[] = [
    { sku: "MB-VEST-001", productName: "Vestido Midi Floral Coral", quantity: 18, category: "Vestidos", classification: "Verão" },
    { sku: "MB-BLUS-002", productName: "Blusa Cropped Canelada Creme", quantity: 5, category: "Blusas", classification: "Básicos" },
    { sku: "MB-CALC-003", productName: "Calça Alfaiataria Terracota", quantity: 20, category: "Calças", classification: "Trabalho" },
    { sku: "MB-SAIA-004", productName: "Saia Godê Preta", quantity: 7, category: "Saias", classification: "Festa" },
    { sku: "MB-CONJ-005", productName: "Conjunto Linho Bege", quantity: 14, category: "Conjuntos", classification: "Verão" },
    { sku: "MB-BLAZ-006", productName: "Blazer Estruturado Preto", quantity: 9, category: "Blazers", classification: "Trabalho" },
    { sku: "MB-BODY-007", productName: "Body Canelado Nude", quantity: 25, category: "Blusas", classification: "Básicos" },
    { sku: "MB-MACA-008", productName: "Macacão Pantalona Coral", quantity: 6, category: "Macacões", classification: "Festa" },
    { sku: "MB-BRIN-009", productName: "Brinco Argola Dourado", quantity: 40, category: "Acessórios", classification: "Bijuterias" },
    { sku: "MB-COLA-010", productName: "Colar Camadas Dourado", quantity: 30, category: "Acessórios", classification: "Bijuterias" },
    { sku: "MB-BOLS-011", productName: "Bolsa Tiracolo Couro Caramelo", quantity: 8, category: "Bolsas", classification: "Acessórios" },
    { sku: "MB-KIMO-013", productName: "Kimono Estampado Terracota", quantity: 11, category: "Blusas", classification: "Verão" },
    { sku: "MB-SHOR-014", productName: "Short Alfaiataria Creme", quantity: 16, category: "Shorts", classification: "Verão" },
    { sku: "MB-VEST-015", productName: "Vestido Longo Festa Preto", quantity: 4, category: "Vestidos", classification: "" }
  ];
  for (const row of physicalRows) {
    await prisma.physicalStockItem.create({
      data: {
        sku: row.sku,
        productName: row.productName,
        quantity: row.quantity,
        category: row.category,
        classification: row.classification || null,
        lastImportId: stockBatch.id
      }
    });
  }

  console.log("Criando cache de produtos da Nuvemshop (fictício)...");
  type NuvemProduct = {
    nuvemshopProductId: string;
    name: string;
    active: boolean;
    category: string | null;
    classification: string | null;
    mainPhotoUrl: string | null;
    mainPhotoUpdatedAt: Date | null;
    variant: { nuvemshopVariantId: string; sku: string; stock: number };
  };
  const nuvemProducts: NuvemProduct[] = [
    { nuvemshopProductId: "9001", name: "Vestido Midi Floral Coral", active: true, category: "Vestidos", classification: "Verão", mainPhotoUrl: null, mainPhotoUpdatedAt: null, variant: { nuvemshopVariantId: "90011", sku: "MB-VEST-001", stock: 12 } },
    { nuvemshopProductId: "9002", name: "Blusa Cropped Canelada Creme", active: true, category: "Blusas", classification: "Básicos", mainPhotoUrl: photo("blusa-cropped-site"), mainPhotoUpdatedAt: daysAgo(20), variant: { nuvemshopVariantId: "90021", sku: "MB-BLUS-002", stock: 9 } },
    { nuvemshopProductId: "9003", name: "Calça Alfaiataria Terracota", active: true, category: "Calças", classification: "Trabalho", mainPhotoUrl: photo("calca-alfaiataria"), mainPhotoUpdatedAt: daysAgo(30), variant: { nuvemshopVariantId: "90031", sku: "MB-CALC-003", stock: 20 } },
    { nuvemshopProductId: "9004", name: "Saia Godê Preta", active: true, category: "Saias", classification: "Festa", mainPhotoUrl: photo("saia-gode-preta"), mainPhotoUpdatedAt: daysAgo(2), variant: { nuvemshopVariantId: "90041", sku: "MB-SAIA-004", stock: 3 } },
    { nuvemshopProductId: "9005", name: "Conjunto Linho Bege", active: true, category: "Conjuntos", classification: "Verão", mainPhotoUrl: photo("conjunto-linho"), mainPhotoUpdatedAt: daysAgo(15), variant: { nuvemshopVariantId: "90051", sku: "MB-CONJ-005", stock: 14 } },
    { nuvemshopProductId: "9006", name: "Blazer Estruturado Preto", active: true, category: "Blazers", classification: "Trabalho", mainPhotoUrl: null, mainPhotoUpdatedAt: null, variant: { nuvemshopVariantId: "90061", sku: "MB-BLAZ-006", stock: 15 } },
    { nuvemshopProductId: "9007", name: "Body Canelado Nude", active: true, category: "Blusas", classification: "Básicos", mainPhotoUrl: photo("body-canelado"), mainPhotoUpdatedAt: daysAgo(40), variant: { nuvemshopVariantId: "90071", sku: "MB-BODY-007", stock: 25 } },
    { nuvemshopProductId: "9008", name: "Macacão Pantalona Coral", active: true, category: "Macacões", classification: "Festa", mainPhotoUrl: photo("macacao-pantalona-site"), mainPhotoUpdatedAt: daysAgo(25), variant: { nuvemshopVariantId: "90081", sku: "MB-MACA-008", stock: 2 } },
    { nuvemshopProductId: "9009", name: "Brinco Argola Dourado", active: true, category: "Acessórios", classification: "Bijuterias", mainPhotoUrl: photo("brinco-argola"), mainPhotoUpdatedAt: daysAgo(50), variant: { nuvemshopVariantId: "90091", sku: "MB-BRIN-009", stock: 40 } },
    { nuvemshopProductId: "9010", name: "Colar Camadas Dourado", active: true, category: "Acessórios", classification: "Bijuterias", mainPhotoUrl: photo("colar-camadas"), mainPhotoUpdatedAt: daysAgo(45), variant: { nuvemshopVariantId: "90101", sku: "MB-COLA-010", stock: 22 } },
    { nuvemshopProductId: "9012", name: "Cinto Fino Preto", active: true, category: "Acessórios", classification: "Básicos", mainPhotoUrl: photo("cinto-fino"), mainPhotoUpdatedAt: daysAgo(60), variant: { nuvemshopVariantId: "90121", sku: "MB-CINT-012", stock: 10 } },
    { nuvemshopProductId: "9015", name: "Vestido Longo Festa Preto", active: true, category: "Vestidos", classification: null, mainPhotoUrl: photo("vestido-longo-festa"), mainPhotoUpdatedAt: daysAgo(10), variant: { nuvemshopVariantId: "90151", sku: "MB-VEST-015", stock: 4 } }
  ];
  for (const p of nuvemProducts) {
    await prisma.nuvemshopProduct.create({
      data: {
        nuvemshopProductId: p.nuvemshopProductId,
        name: p.name,
        active: p.active,
        category: p.category,
        classification: p.classification,
        mainPhotoUrl: p.mainPhotoUrl,
        mainPhotoUpdatedAt: p.mainPhotoUpdatedAt,
        variants: {
          create: [{ nuvemshopVariantId: p.variant.nuvemshopVariantId, sku: p.variant.sku, stock: p.variant.stock }]
        }
      }
    });
  }

  console.log("Criando fotos do estoque físico (fictícias)...");
  const photoBatch = await prisma.importBatch.findFirst({ where: { type: "PHOTOS" } });
  const physicalPhotos = [
    { sku: "MB-VEST-001", photoUrl: photo("vestido-midi-floral"), photoUpdatedAt: daysAgo(1), syncedAt: null as Date | null },
    { sku: "MB-BLUS-002", photoUrl: photo("blusa-cropped-nova"), photoUpdatedAt: daysAgo(1), syncedAt: null },
    { sku: "MB-SAIA-004", photoUrl: photo("saia-gode-preta"), photoUpdatedAt: daysAgo(3), syncedAt: daysAgo(2) },
    { sku: "MB-BLAZ-006", photoUrl: photo("blazer-estruturado"), photoUpdatedAt: daysAgo(1), syncedAt: null },
    { sku: "MB-MACA-008", photoUrl: photo("macacao-pantalona-novo"), photoUpdatedAt: daysAgo(1), syncedAt: daysAgo(25) }
  ];
  for (const p of physicalPhotos) {
    await prisma.physicalPhotoItem.create({
      data: {
        sku: p.sku,
        photoUrl: p.photoUrl,
        photoUpdatedAt: p.photoUpdatedAt,
        syncedAt: p.syncedAt,
        lastImportId: photoBatch?.id,
        // @updatedAt normalmente é automático, mas para os dados fictícios
        // fixamos no mesmo instante de "importação" (senão o Prisma grava o
        // horário real do seed, sempre mais recente que qualquer syncedAt no
        // passado, e todo item apareceria como pendente mesmo o já sincronizado).
        updatedAt: p.photoUpdatedAt
      }
    });
  }

  console.log("Criando histórico de sincronizações (fictício)...");
  const logs = [
    { type: "STOCK" as const, scope: "AUTO" as const, status: "SUCCESS" as const, sku: "MB-BODY-007", productName: "Body Canelado Nude", message: "Estoque de Body Canelado Nude (MB-BODY-007) atualizado para 25.", createdAt: daysAgo(6), userId: null },
    { type: "STOCK" as const, scope: "AUTO" as const, status: "ERROR" as const, sku: "MB-BOLS-011", productName: "Bolsa Tiracolo Couro Caramelo", message: "Falha ao sincronizar estoque de Bolsa Tiracolo Couro Caramelo (MB-BOLS-011).", errorDetail: "Nuvemshop API 429: limite de requisições excedido.", createdAt: daysAgo(6, -2), userId: null },
    { type: "PHOTO" as const, scope: "AUTO" as const, status: "ERROR" as const, sku: "MB-BRIN-009", productName: "Brinco Argola Dourado", message: "Falha ao reenviar foto de Brinco Argola Dourado (MB-BRIN-009).", errorDetail: "Nuvemshop API 422: formato de imagem não suportado.", createdAt: daysAgo(6, -4), userId: null },
    { type: "PHOTO" as const, scope: "SINGLE" as const, status: "SUCCESS" as const, sku: "MB-SAIA-004", productName: "Saia Godê Preta", message: "Foto de Saia Godê Preta (MB-SAIA-004) reenviada para a Nuvemshop.", createdAt: daysAgo(2), userId: admin.id },
    { type: "STOCK" as const, scope: "BATCH" as const, status: "SUCCESS" as const, sku: "MB-CALC-003", productName: "Calça Alfaiataria Terracota", message: "Estoque de Calça Alfaiataria Terracota (MB-CALC-003) atualizado para 20.", createdAt: daysAgo(1), userId: admin.id },
    { type: "STOCK" as const, scope: "BATCH" as const, status: "ERROR" as const, sku: "MB-MACA-008", productName: "Macacão Pantalona Coral", message: "Falha ao sincronizar estoque de Macacão Pantalona Coral (MB-MACA-008).", errorDetail: "Nuvemshop API 500: erro interno ao atualizar variante.", createdAt: daysAgo(1), userId: admin.id },
    { type: "PHOTO" as const, scope: "AUTO" as const, status: "ERROR" as const, sku: "MB-BLAZ-006", productName: "Blazer Estruturado Preto", message: "Falha ao reenviar foto de Blazer Estruturado Preto (MB-BLAZ-006).", errorDetail: "Nuvemshop API 408: tempo de conexão esgotado.", createdAt: daysAgo(0, 3), userId: null }
  ];

  const createdLogs = [];
  for (const log of logs) {
    createdLogs.push(await prisma.syncLog.create({ data: log }));
  }

  console.log("Criando alertas (fictícios)...");
  const failedBolsaLog = createdLogs[1];
  const failedBrincoLog = createdLogs[2];
  const failedMacacaoLog = createdLogs[5];
  const failedBlazerLog = createdLogs[6];

  await prisma.alert.create({
    data: {
      type: "STOCK_SYNC_FAILED",
      sku: "MB-BOLS-011",
      productName: "Bolsa Tiracolo Couro Caramelo",
      message: "Nuvemshop API 429: limite de requisições excedido.",
      status: "RESOLVED",
      syncLogId: failedBolsaLog.id,
      resolvedById: admin.id,
      resolvedAt: daysAgo(5),
      createdAt: daysAgo(6, -2)
    }
  });
  await prisma.alert.create({
    data: {
      type: "PHOTO_SYNC_FAILED",
      sku: "MB-BRIN-009",
      productName: "Brinco Argola Dourado",
      message: "Nuvemshop API 422: formato de imagem não suportado.",
      status: "DISMISSED",
      syncLogId: failedBrincoLog.id,
      resolvedById: admin.id,
      resolvedAt: daysAgo(5),
      createdAt: daysAgo(6, -4)
    }
  });
  await prisma.alert.create({
    data: {
      type: "STOCK_SYNC_FAILED",
      sku: "MB-MACA-008",
      productName: "Macacão Pantalona Coral",
      message: "Nuvemshop API 500: erro interno ao atualizar variante.",
      status: "PENDING",
      syncLogId: failedMacacaoLog.id,
      createdAt: daysAgo(1)
    }
  });
  await prisma.alert.create({
    data: {
      type: "PHOTO_SYNC_FAILED",
      sku: "MB-BLAZ-006",
      productName: "Blazer Estruturado Preto",
      message: "Nuvemshop API 408: tempo de conexão esgotado.",
      status: "PENDING",
      syncLogId: failedBlazerLog.id,
      createdAt: daysAgo(0, 3)
    }
  });

  console.log("\nDados fictícios criados com sucesso.");
  console.log("Estoque físico: 14 produtos | Nuvemshop: 12 produtos ativos | Fotos: 4 pendências (1 já sincronizada) | Logs: 7 | Alertas: 4 (2 pendentes)");
  console.log("\nRode `npm run seed:demo:clear` quando quiser remover tudo isso e conectar dados reais.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
