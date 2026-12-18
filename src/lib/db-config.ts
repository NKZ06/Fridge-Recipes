/**
 * Настройки подключения к базе берутся только из переменных окружения:
 *
 * - TURSO_DATABASE_URL — адрес базы Turso (libsql://…). Если не задан, используется
 *   локальный файл prisma/dev.db — так удобно разрабатывать без интернета.
 * - TURSO_AUTH_TOKEN — токен доступа к базе Turso. Для локального файла не нужен.
 *
 * Модуль без "server-only", потому что его используют и сервер Next.js, и скрипты
 * (seed, миграции).
 */
export const LOCAL_DATABASE_URL = "file:./prisma/dev.db";

export type DatabaseConfig = { url: string; authToken?: string };

type Env = Record<string, string | undefined>;

function isLocalUrl(url: string): boolean {
  if (url.startsWith("file:")) return true;
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export function getDatabaseConfig(env: Env = process.env): DatabaseConfig {
  const url = env.TURSO_DATABASE_URL?.trim() || LOCAL_DATABASE_URL;
  const authToken = env.TURSO_AUTH_TOKEN?.trim() || undefined;

  if (env.VERCEL && url.startsWith("file:")) {
    throw new Error(
      "На Vercel нельзя хранить базу в файле: задайте переменную окружения TURSO_DATABASE_URL (libsql://…).",
    );
  }
  if (!isLocalUrl(url) && !authToken) {
    throw new Error("Для удалённой базы Turso задайте переменную окружения TURSO_AUTH_TOKEN.");
  }
  return authToken ? { url, authToken } : { url };
}
