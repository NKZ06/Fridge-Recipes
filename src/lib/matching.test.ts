import { describe, expect, it } from "vitest";
import { matchRecipes, groupRecipes, type MatchIngredient } from "./matching";
import { normalizeName } from "./normalize";

const ing = (name: string, isBasic = false): MatchIngredient => ({
  name,
  normalizedName: normalizeName(name),
  amount: null,
  isBasic,
});
const soon = (days: Record<string, number>) => new Map(Object.entries(days));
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
    const { cookNow } = groupRecipes(matchRecipes(recipes, have), soon({ помидоры: 2 }));
    // Омлет и салат полные; салат использует помидоры, поэтому выше, хотя омлет раньше по алфавиту.
    expect(cookNow.map((m) => [m.recipe.title, m.expiringCount])).toEqual([
      ["Салат", 1],
      ["Омлет", 0],
    ]);
  });

  it("«Почти готово»: не хватает 1–2, сначала со скоропортящимися", () => {
    const { almost } = groupRecipes(matchRecipes(recipes, have), soon({ молоко: 1 }));
    // Паста: нет чеснока (1). Блины: нет муки (1), но используют молоко. Суп: нет 3 — не попадает.
    expect(almost.map((m) => [m.recipe.title, m.missing.map((i) => i.name)])).toEqual([
      ["Блины", ["Мука"]],
      ["Паста", ["Чеснок"]],
    ]);
  });

  it("базовые ингредиенты не считаются недостающими", () => {
    const { cookNow } = groupRecipes(matchRecipes([soup], products("картофель", "морковь", "лук", "курица")), soon({}));
    expect(cookNow.map((m) => m.recipe.title)).toEqual(["Суп"]);
    expect(cookNow[0].missing).toEqual([]);
  });

  it("«Все рецепты» — только те, что не попали в верхние блоки, без повторов", () => {
    const { cookNow, almost, rest } = groupRecipes(matchRecipes(recipes, have), soon({}));
    expect(rest.map((m) => m.recipe.title)).toEqual(["Суп"]);
    const ids = [...cookNow, ...almost, ...rest].map((m) => m.recipe.id);
    expect(new Set(ids).size).toBe(recipes.length);
    expect(ids).toHaveLength(recipes.length);
  });

  it("сначала рецепт с самым срочным продуктом, даже если скоропортящихся в нём меньше", () => {
    // Оба рецепта полные. В «Сегодня» — один продукт со сроком «сегодня последний день»,
    // в «Через три дня» — два продукта с «осталось 3 дня».
    const today = { id: 10, title: "Сегодня", ingredients: [ing("Творог"), ing("Мука")] };
    const later = { id: 11, title: "Через три дня", ingredients: [ing("Сметана"), ing("Сыр"), ing("Мука")] };
    const { cookNow } = groupRecipes(
      matchRecipes([later, today], products("творог", "мука", "сметана", "сыр")),
      soon({ творог: 0, сметана: 3, сыр: 3 }),
    );
    expect(cookNow.map((m) => [m.recipe.title, m.urgentDays, m.expiringCount])).toEqual([
      ["Сегодня", 0, 1],
      ["Через три дня", 3, 2],
    ]);
  });

  it("при равном сроке выше рецепт с бо́льшим числом скоропортящихся, затем с большей долей", () => {
    const a = { id: 20, title: "А", ingredients: [ing("Сыр"), ing("Хлеб"), ing("Колбаса")] }; // 1 скоропорт., 2/3
    const b = { id: 21, title: "Б", ingredients: [ing("Сыр"), ing("Сметана"), ing("Рис"), ing("Мука")] }; // 2, 2/4
    const c = { id: 22, title: "В", ingredients: [ing("Сыр"), ing("Хлеб"), ing("Соль", true), ing("Рис")] }; // 1, 2/3
    const d = { id: 23, title: "Г", ingredients: [ing("Сыр"), ing("Сметана"), ing("Хлеб")] }; // 2, 3/3 — в cookNow
    const { almost } = groupRecipes(
      matchRecipes([a, b, c, d], products("сыр", "сметана", "хлеб")),
      soon({ сыр: 2, сметана: 2 }),
    );
    expect(almost.map((m) => [m.recipe.title, m.expiringCount, m.share])).toEqual([
      ["Б", 2, 0.5],
      ["А", 1, 2 / 3],
      ["В", 1, 2 / 3],
    ]);
  });
});
