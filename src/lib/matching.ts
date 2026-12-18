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
};

/**
 * Делит рецепты на блоки страницы «Что приготовить»:
 * - cookNow: есть все ингредиенты; сначала рецепты, где больше скоро портящихся продуктов;
 * - almost: не хватает 1–2 ингредиентов; сначала больше скоро портящихся, затем меньше недостающих;
 * - all: все рецепты в порядке matchRecipes (по доле имеющихся).
 * При равенстве сохраняется порядок matchRecipes.
 */
export function groupRecipes<R extends MatchRecipe>(matches: RecipeMatch<R>[], expiringNames: Set<string>) {
  const all: GroupedMatch<R>[] = matches.map((match) => ({
    ...match,
    expiringCount: new Set(
      match.recipe.ingredients
        .filter((i) => !i.isBasic && expiringNames.has(i.normalizedName))
        .map((i) => i.normalizedName),
    ).size,
  }));

  const byExpiring = (list: GroupedMatch<R>[]) =>
    list
      .map((m, index) => ({ m, index }))
      .sort(
        (a, b) =>
          b.m.expiringCount - a.m.expiringCount ||
          a.m.missing.length - b.m.missing.length ||
          a.index - b.index,
      )
      .map(({ m }) => m);

  return {
    cookNow: byExpiring(all.filter((m) => m.missing.length === 0)),
    almost: byExpiring(all.filter((m) => m.missing.length >= 1 && m.missing.length <= ALMOST_MAX_MISSING)),
    all,
  };
}
