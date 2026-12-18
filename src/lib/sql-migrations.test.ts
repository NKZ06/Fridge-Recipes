import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pendingMigrations, splitSqlStatements } from "./sql-migrations";

describe("splitSqlStatements", () => {
  it("делит SQL на команды и убирает комментарии", () => {
    const sql = `-- CreateTable
CREATE TABLE "A" (
    "id" INTEGER NOT NULL PRIMARY KEY
);

-- CreateIndex
CREATE INDEX "A_id_idx" ON "A"("id");
`;
    expect(splitSqlStatements(sql)).toEqual([
      'CREATE TABLE "A" (\n    "id" INTEGER NOT NULL PRIMARY KEY\n)',
      'CREATE INDEX "A_id_idx" ON "A"("id")',
    ]);
  });

  it("разбирает настоящие миграции проекта", () => {
    const dir = join(process.cwd(), "prisma/migrations");
    for (const name of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      const statements = splitSqlStatements(readFileSync(join(dir, name.name, "migration.sql"), "utf8"));
      expect(statements.length).toBeGreaterThan(0);
      for (const s of statements) expect(s).toMatch(/^(CREATE|ALTER|DROP|INSERT|UPDATE|DELETE|PRAGMA)\b/);
    }
  });
});

describe("pendingMigrations", () => {
  it("возвращает неприменённые миграции по порядку", () => {
    expect(pendingMigrations(["20270101_b", "20261218_a", "20270201_c"], ["20261218_a"])).toEqual([
      "20270101_b",
      "20270201_c",
    ]);
  });
});
