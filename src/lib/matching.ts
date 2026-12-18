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

/**
 * Рецепты, в которых используется хотя бы один скоро портящийся продукт.
 * Сортировка: сначала больше таких продуктов, затем по доле имеющихся (порядок matches).
 */
export function recommendForExpiring<R extends MatchRecipe>(
  matches: RecipeMatch<R>[],
  expiringNames: Set<string>,
): { match: RecipeMatch<R>; expiringCount: number }[] {
  return matches
    .map((match, index) => ({
      match,
      index,
      expiringCount: new Set(
        match.recipe.ingredients.filter((i) => !i.isBasic && expiringNames.has(i.normalizedName)).map((i) => i.normalizedName),
      ).size,
    }))
    .filter((r) => r.expiringCount > 0)
    .sort((a, b) => b.expiringCount - a.expiringCount || a.index - b.index)
    .map(({ match, expiringCount }) => ({ match, expiringCount }));
}
