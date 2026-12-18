import { describe, expect, it } from "vitest";
import { matchRecipes, recommendForExpiring, type MatchIngredient } from "./matching";
import { normalizeName } from "./normalize";

const ing = (name: string, isBasic = false): MatchIngredient => ({
  name,
  normalizedName: normalizeName(name),
  amount: null,
  isBasic,
});
const products = (...names: string[]) => names.map((n) => ({ normalizedName: normalizeName(n) }));

const omelet = { id: 1, title: "Омлет", ingredients: [ing("Яйца"), ing("Молоко"), ing("Соль", true)] };
const pasta = { id: 2, title: "Паста", ingredients: [ing("Макароны"), ing("Сыр"), ing("Помидоры"), ing("Чеснок")] };
const salad = { id: 3, title: "Салат", ingredients: [ing("Огурцы"), ing("Помидоры")] };

describe("matchRecipes", () => {
  it("не считает базовые ингредиенты недостающими", () => {
    const [m] = matchRecipes([omelet], products("яйца", "молоко"));
    expect(m.share).toBe(1);
    expect(m.missing).toEqual([]);
    expect(m.requiredCount).toBe(2);
  });

  it("находит недостающее и сравнивает без учёта регистра и ё", () => {
    const [m] = matchRecipes([pasta], products("МАКАРОНЫ", "сыр"));
    expect(m.haveCount).toBe(2);
    expect(m.share).toBe(0.5);
    expect(m.missing.map((i) => i.name)).toEqual(["Помидоры", "Чеснок"]);
  });

  it("сортирует по доле, затем по числу недостающих", () => {
    // Салат 2/2, паста 3/4, омлет 1/2.
    const result = matchRecipes([pasta, omelet, salad], products("яйца", "макароны", "сыр", "огурцы", "помидоры"));
    expect(result.map((m) => m.recipe.title)).toEqual(["Салат", "Паста", "Омлет"]);
  });

  it("при равной доле выше рецепт с меньшим числом недостающих", () => {
    const result = matchRecipes([pasta, omelet], products("яйца", "макароны", "сыр"));
    expect(result.map((m) => [m.recipe.title, m.share, m.missing.length])).toEqual([
      ["Омлет", 0.5, 1],
      ["Паста", 0.5, 2],
    ]);
  });
});

describe("recommendForExpiring", () => {
  it("оставляет рецепты со скоро портящимися продуктами, сначала где их больше", () => {
    const matches = matchRecipes([pasta, omelet, salad], products("яйца", "молоко", "помидоры", "сыр"));
    const expiring = new Set(["помидоры", "сыр"]);
    const result = recommendForExpiring(matches, expiring);
    expect(result.map((r) => [r.match.recipe.title, r.expiringCount])).toEqual([
      ["Паста", 2],
      ["Салат", 1],
    ]);
  });
});
