/** Сколько дней вперёд (включая сегодня) считать «скоро испортится». */
export const SOON_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ExpiryStatus = "none" | "ok" | "soon" | "expired";

/**
 * Сегодняшняя дата в часовом поясе сервера, в том же виде, что и срок годности в базе
 * (полночь UTC). Приложение запускается локально, поэтому пояс сервера совпадает с вашим.
 */
export function today(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/** Сколько дней осталось до конца срока: 0 — сегодня последний день, −1 — истёк вчера. */
export function daysLeft(expiresAt: Date, todayDate: Date): number {
  return Math.round((expiresAt.getTime() - todayDate.getTime()) / DAY_MS);
}

export function expiryStatus(expiresAt: Date | null, todayDate: Date): ExpiryStatus {
  if (!expiresAt) return "none";
  const days = daysLeft(expiresAt, todayDate);
  if (days < 0) return "expired";
  if (days <= SOON_DAYS) return "soon";
  return "ok";
}

function pluralDays(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
  return "дней";
}

/** Короткая подпись для статуса срока: «истёк», «сегодня последний день», «остался 1 день». */
export function expiryLabel(expiresAt: Date, todayDate: Date): string {
  const days = daysLeft(expiresAt, todayDate);
  if (days < 0) return "срок истёк";
  if (days === 0) return "сегодня последний день";
  if (days === 1) return "остался 1 день";
  return `осталось ${days} ${pluralDays(days)}`;
}

/**
 * Продукты, которые можно использовать при подборе рецептов: без срока или со сроком
 * не раньше сегодняшнего дня. Просроченные (срок вчера и раньше) отбрасываются.
 */
export function withoutExpired<T extends { expiresAt: Date | null }>(products: T[], todayDate: Date): T[] {
  return products.filter((p) => expiryStatus(p.expiresAt, todayDate) !== "expired");
}
