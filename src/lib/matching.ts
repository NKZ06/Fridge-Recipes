import { normalizeName } from "./normalize";

export type MatchIngredient = { name: string; normalizedName: string; amount: string | null; isBasic: boolean };
export type MatchRecipe = { id: number; title: string; ingredients: MatchIngredient[] };
export type MatchProduct = { normalizedName: string };

export type RecipeMatch<R extends MatchRecipe> = {
  recipe: R;
  /** Небазовые ингредиенты рецепта. */
  requiredCount: number;
  haveCount: number;
  /** Доля имеющихся небазовых ингредиентов, от 0 до 1. */
  share: number;
  missing: MatchIngredient[];
};

/**
 * Считает для каждого рецепта, какая доля ингредиентов есть дома и чего не хватает,
 * и сортирует: сначала по доле (по убыванию), при равенстве — меньше недостающих выше,
 * затем по названию.
 *
 * Сравнение идёт по нормализованному названию; количество не учитывается.
 * Базовые ингредиенты (соль, перец, масло, вода) считаются имеющимися всегда.
 */
export function matchRecipes<R extends MatchRecipe>(recipes: R[], products: MatchProduct[]): RecipeMatch<R>[] {
  const have = new Set(products.map((p) => normalizeName(p.normalizedName)));

  return recipes
    .map((recipe) => {
      const required = recipe.ingredients.filter((i) => !i.isBasic);
      const missing = required.filter((i) => !have.has(i.normalizedName));
      const haveCount = required.length - missing.length;
      return {
        recipe,
        requiredCount: required.length,
        haveCount,
        share: required.length === 0 ? 1 : haveCount / required.length,
        missing,
      };
    })
    .sort(
      (a, b) =>
        b.share - a.share ||
        a.missing.length - b.missing.length ||
        a.recipe.title.localeCompare(b.recipe.title, "ru"),
    );
}

/** Сколько недостающих ингредиентов допускается в блоке «Почти готово». */
export const ALMOST_MAX_MISSING = 2;

export type GroupedMatch<R extends MatchRecipe> = RecipeMatch<R> & {
  /** Сколько разных скоро портящихся продуктов использует рецепт. */
  expiringCount: number;
  /** Сколько дней осталось у самого срочного продукта рецепта; null, если таких нет. */
  urgentDays: number | null;
};

/**
 * Делит рецепты на блоки страницы «Что приготовить».
 *
 * `expiringDays` — скоро портящиеся продукты: нормализованное название → сколько дней осталось
 * (0 — сегодня последний день).
 *
 * - cookNow: есть все ингредиенты;
 * - almost: не хватает 1–2 ингредиентов;
 * - rest: остальные рецепты (не хватает больше двух) в порядке matchRecipes.
 *
 * Внутри cookNow и almost порядок такой: сначала по сроку самого срочного продукта
 * (меньше дней — выше, рецепты без скоропортящихся в конце), затем по числу скоро портящихся
 * продуктов (больше — выше), затем по доле имеющихся ингредиентов. Дальше — порядок matchRecipes.
 */
export function groupRecipes<R extends MatchRecipe>(matches: RecipeMatch<R>[], expiringDays: Map<string, number>) {
  const all: GroupedMatch<R>[] = matches.map((match) => {
    const used = new Set(
      match.recipe.ingredients
        .filter((i) => !i.isBasic && expiringDays.has(i.normalizedName))
        .map((i) => i.normalizedName),
    );
    const days = [...used].map((name) => expiringDays.get(name)!);
    return { ...match, expiringCount: used.size, urgentDays: days.length > 0 ? Math.min(...days) : null };
  });

  const byUrgency = (list: GroupedMatch<R>[]) =>
    list
      .map((m, index) => ({ m, index }))
      .sort(
        (a, b) =>
          (a.m.urgentDays ?? Infinity) - (b.m.urgentDays ?? Infinity) ||
          b.m.expiringCount - a.m.expiringCount ||
          b.m.share - a.m.share ||
          a.index - b.index,
      )
      .map(({ m }) => m);

  return {
    cookNow: byUrgency(all.filter((m) => m.missing.length === 0)),
    almost: byUrgency(all.filter((m) => m.missing.length >= 1 && m.missing.length <= ALMOST_MAX_MISSING)),
    rest: all.filter((m) => m.missing.length > ALMOST_MAX_MISSING),
  };
}
