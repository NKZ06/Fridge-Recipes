/**
 * Приводит название продукта или ингредиента к виду для сравнения:
 * нижний регистр, «ё» → «е», одиночные пробелы, без пробелов по краям.
 */
export function normalizeName(name: string): string {
  return name.toLowerCase().replaceAll("ё", "е").replace(/\s+/g, " ").trim();
}
