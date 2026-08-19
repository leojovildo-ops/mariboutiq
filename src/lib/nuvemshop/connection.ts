import { prisma } from "@/lib/prisma";
import { NuvemshopClient } from "./client";

export async function getActiveConnection() {
  return prisma.nuvemshopConnection.findFirst({ orderBy: { connectedAt: "desc" } });
}

export async function getNuvemshopClient(): Promise<NuvemshopClient> {
  const connection = await getActiveConnection();
  if (!connection) {
    throw new Error("Nenhuma credencial da Nuvemshop conectada. Configure em Configurações.");
  }
  return new NuvemshopClient(connection.storeId, connection.accessToken);
}
