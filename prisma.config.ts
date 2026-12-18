import "dotenv/config";
import { defineConfig } from "prisma/config";
import { LOCAL_DATABASE_URL } from "./src/lib/db-config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // Prisma CLI (migrate dev, migrate deploy) работает только с локальным файлом.
  // В Turso миграции применяются командой npm run db:deploy (см. README).
  datasource: {
    url: LOCAL_DATABASE_URL,
  },
});
