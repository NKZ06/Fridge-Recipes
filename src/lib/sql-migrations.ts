/**
 * Разбирает migration.sql, который генерирует Prisma, на отдельные SQL-команды.
 * Prisma пишет по одной команде на блок, каждая заканчивается «;» в конце строки,
 * комментарии — строки, начинающиеся с «--».
 */
export function splitSqlStatements(sql: string): string[] {
  return sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(/;\s*(?:\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
}

/** Миграции, которые ещё не применены, в порядке имён (Prisma добавляет к имени дату). */
export function pendingMigrations(all: string[], applied: Iterable<string>): string[] {
  const done = new Set(applied);
  return [...all].sort().filter((name) => !done.has(name));
}
