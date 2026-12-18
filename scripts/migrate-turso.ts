/**
 * Применяет миграции из prisma/migrations к базе из TURSO_DATABASE_URL.
 *
 * Prisma Migrate не умеет подключаться к Turso напрямую, поэтому SQL из миграций
 * выполняется через @libsql/client. Применённые миграции записываются в таблицу
 * _turso_migrations, так что команду можно запускать повторно: выполнятся только новые.
 *
 * Запуск: npm run db:deploy
 */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { getDatabaseConfig } from "../src/lib/db-config";
import { pendingMigrations, splitSqlStatements } from "../src/lib/sql-migrations";

const MIGRATIONS_DIR = join(process.cwd(), "prisma", "migrations");

async function main() {
  const config = getDatabaseConfig();
  const target = config.url.startsWith("file:") ? config.url : new URL(config.url).host;
  console.log(`База: ${target}`);

  const client = createClient(config);
  try {
    await client.execute(
      "CREATE TABLE IF NOT EXISTS _turso_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)",
    );
    const applied = (await client.execute("SELECT name FROM _turso_migrations")).rows.map((r) => String(r.name));
    const all = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    const pending = pendingMigrations(all, applied);

    if (pending.length === 0) {
      console.log("Новых миграций нет.");
      return;
    }

    for (const name of pending) {
      const sql = readFileSync(join(MIGRATIONS_DIR, name, "migration.sql"), "utf8");
      // batch выполняется в одной транзакции: миграция применяется целиком или никак.
      await client.batch(
        [
          ...splitSqlStatements(sql),
          { sql: "INSERT INTO _turso_migrations (name, applied_at) VALUES (?, ?)", args: [name, new Date().toISOString()] },
        ],
        "write",
      );
      console.log(`Применена миграция ${name}`);
    }
  } finally {
    client.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
