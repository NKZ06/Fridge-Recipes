/**
 * Срок годности — это календарная дата без времени. В базе храним её как полночь UTC,
 * а сравниваем и показываем тоже в UTC, чтобы дата не «съезжала» из-за часового пояса.
 */

/** "2026-12-31" → Date (полночь UTC) или null, если строка пустая или некорректная. */
export function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Date → "31.12.2026". */
export function formatDate(date: Date): string {
  return date.toLocaleDateString("ru-RU", { timeZone: "UTC" });
}
