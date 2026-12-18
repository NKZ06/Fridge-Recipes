import { describe, expect, it } from "vitest";
import { normalizeName } from "./normalize";

describe("normalizeName", () => {
  it("приводит к нижнему регистру, заменяет ё и лишние пробелы", () => {
    expect(normalizeName("  Свёкла  ")).toBe("свекла");
    expect(normalizeName("Лук   Репчатый")).toBe("лук репчатый");
  });
});
