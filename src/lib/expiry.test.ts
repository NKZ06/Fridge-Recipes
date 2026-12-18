import { describe, expect, it } from "vitest";
import { daysLeft, expiryLabel, expiryStatus, today, withoutExpired } from "./expiry";
import { matchRecipes } from "./matching";

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("today", () => {
  it("берёт календарную дату в местном поясе и возвращает полночь UTC", () => {
    expect(today(new Date(2026, 11, 18, 23, 59)).toISOString()).toBe("2026-12-18T00:00:00.000Z");
    expect(today(new Date(2026, 11, 18, 0, 1)).toISOString()).toBe("2026-12-18T00:00:00.000Z");
  });
});

describe("expiryStatus", () => {
  const t = d("2026-12-18");

  it("без срока — none", () => {
    expect(expiryStatus(null, t)).toBe("none");
  });

  it("сегодня и ближайшие 3 дня — soon", () => {
    expect(expiryStatus(d("2026-12-18"), t)).toBe("soon");
    expect(expiryStatus(d("2026-12-21"), t)).toBe("soon");
  });

  it("через 4 дня и позже — ok", () => {
    expect(expiryStatus(d("2026-12-22"), t)).toBe("ok");
  });

  it("вчера и раньше — expired", () => {
    expect(expiryStatus(d("2026-12-17"), t)).toBe("expired");
  });

  it("считает дни через границу года", () => {
    expect(daysLeft(d("2027-01-02"), d("2026-12-30"))).toBe(3);
  });
});

describe("expiryLabel", () => {
  const t = d("2026-12-18");
  it("склоняет дни", () => {
    expect(expiryLabel(d("2026-12-17"), t)).toBe("срок истёк");
    expect(expiryLabel(d("2026-12-18"), t)).toBe("сегодня последний день");
    expect(expiryLabel(d("2026-12-19"), t)).toBe("остался 1 день");
    expect(expiryLabel(d("2026-12-21"), t)).toBe("осталось 3 дня");
    expect(expiryLabel(d("2026-12-23"), t)).toBe("осталось 5 дней");
  });
});

describe("withoutExpired", () => {
  const t = d("2026-12-18");
  const products = [
    { normalizedName: "яйца", expiresAt: d("2026-12-25") },
    { normalizedName: "молоко", expiresAt: d("2026-12-17") },
    { normalizedName: "сметана", expiresAt: d("2026-12-18") },
    { normalizedName: "соль", expiresAt: null },
  ];

  it("убирает продукты со сроком раньше сегодняшнего дня", () => {
    expect(withoutExpired(products, t).map((p) => p.normalizedName)).toEqual(["яйца", "сметана", "соль"]);
  });

  it("просроченный продукт попадает в недостающие при подборе рецептов", () => {
    const omelet = {
      id: 1,
      title: "Омлет",
      ingredients: [
        { name: "Яйца", normalizedName: "яйца", amount: null, isBasic: false },
        { name: "Молоко", normalizedName: "молоко", amount: null, isBasic: false },
      ],
    };
    const [match] = matchRecipes([omelet], withoutExpired(products, t));
    expect(match.missing.map((i) => i.name)).toEqual(["Молоко"]);
    expect(match.share).toBe(0.5);
  });
});
