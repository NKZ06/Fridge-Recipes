import "server-only";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";
import { getDatabaseConfig } from "./db-config";

function createClient() {
  const adapter = new PrismaLibSql(getDatabaseConfig());
  return new PrismaClient({ adapter });
}

// В режиме разработки модуль перезагружается, поэтому храним клиент в globalThis,
// чтобы не открывать новое соединение при каждом изменении кода.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
