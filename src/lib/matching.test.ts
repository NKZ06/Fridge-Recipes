import { describe, expect, it } from "vitest";
import { matchRecipes, groupRecipes, type MatchIngredient } from "./matching";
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

describe("groupRecipes", () => {
  const soup = {
    id: 4,
    title: "Суп",
    ingredients: [ing("Картофель"), ing("Морковь"), ing("Лук"), ing("Курица"), ing("Вода", true)],
  };
  const pancakes = { id: 5, title: "Блины", ingredients: [ing("Молоко"), ing("Яйца"), ing("Мука")] };
  const recipes = [omelet, pasta, salad, soup, pancakes];
  // Есть: яйца, молоко, макароны, сыр, помидоры, огурцы, картофель.
  const have = products("яйца", "молоко", "макароны", "сыр", "помидоры", "огурцы", "картофель");

  it("«Готовим сейчас»: только полные рецепты, сначала со скоропортящимися", () => {
    const { cookNow } = groupRecipes(matchRecipes(recipes, have), new Set(["помидоры"]));
    // Омлет и салат полные; салат использует помидоры, поэтому выше, хотя омлет раньше по алфавиту.
    expect(cookNow.map((m) => [m.recipe.title, m.expiringCount])).toEqual([
      ["Салат", 1],
      ["Омлет", 0],
    ]);
  });

  it("«Почти готово»: не хватает 1–2, сначала со скоропортящимися, затем меньше недостающих", () => {
    const { almost } = groupRecipes(matchRecipes(recipes, have), new Set(["молоко"]));
    // Паста: нет чеснока (1). Блины: нет муки (1), но используют молоко. Суп: нет 3 — не попадает.
    expect(almost.map((m) => [m.recipe.title, m.missing.map((i) => i.name)])).toEqual([
      ["Блины", ["Мука"]],
      ["Паста", ["Чеснок"]],
    ]);
  });

  it("базовые ингредиенты не считаются недостающими, «Все рецепты» содержит всё", () => {
    const { cookNow, all } = groupRecipes(matchRecipes([soup], products("картофель", "морковь", "лук", "курица")), new Set());
    expect(cookNow.map((m) => m.recipe.title)).toEqual(["Суп"]);
    expect(groupRecipes(matchRecipes(recipes, have), new Set()).all).toHaveLength(recipes.length);
    expect(all[0].missing).toEqual([]);
  });
});
