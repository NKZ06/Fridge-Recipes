export const UNITS = ["шт", "г", "кг", "мл", "л", "уп"] as const;
export type Unit = (typeof UNITS)[number];

export function isUnit(value: string): value is Unit {
  return (UNITS as readonly string[]).includes(value);
}
