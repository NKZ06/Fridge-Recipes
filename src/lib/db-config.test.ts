import { describe, expect, it } from "vitest";
import { getDatabaseConfig, LOCAL_DATABASE_URL } from "./db-config";

describe("getDatabaseConfig", () => {
  it("без переменных использует локальный файл", () => {
    expect(getDatabaseConfig({})).toEqual({ url: LOCAL_DATABASE_URL });
  });

  it("берёт адрес и токен Turso из окружения", () => {
    expect(
      getDatabaseConfig({ TURSO_DATABASE_URL: " libsql://fridge-me.turso.io ", TURSO_AUTH_TOKEN: "secret" }),
    ).toEqual({ url: "libsql://fridge-me.turso.io", authToken: "secret" });
  });

  it("требует токен для удалённой базы", () => {
    expect(() => getDatabaseConfig({ TURSO_DATABASE_URL: "libsql://fridge-me.turso.io" })).toThrow(
      /TURSO_AUTH_TOKEN/,
    );
  });

  it("не требует токен для локального сервера libSQL", () => {
    expect(getDatabaseConfig({ TURSO_DATABASE_URL: "http://127.0.0.1:8080" })).toEqual({
      url: "http://127.0.0.1:8080",
    });
  });

  it("на Vercel не разрешает файловую базу", () => {
    expect(() => getDatabaseConfig({ VERCEL: "1" })).toThrow(/TURSO_DATABASE_URL/);
  });
});
