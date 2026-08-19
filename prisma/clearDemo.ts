// Remove os dados fictícios criados por seedDemo.ts, preparando o banco
// para receber a importação real do estoque físico e a conexão real com a
// Nuvemshop. Não mexe em usuários nem na conexão da Nuvemshop.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.alert.deleteMany({});
  await prisma.syncLog.deleteMany({});
  await prisma.nuvemshopProduct.deleteMany({}); // cascade apaga as variants
  await prisma.physicalPhotoItem.deleteMany({});
  await prisma.physicalStockItem.deleteMany({});
  await prisma.importBatch.deleteMany({});
  console.log("Dados fictícios removidos. Usuários e conexão com a Nuvemshop foram preservados.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
