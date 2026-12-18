import type { RecipeMatch } from "@/lib/matching";

export type CardRecipe = {
  id: number;
  title: string;
  description: string;
  steps: string;
  timeMinutes: number;
  servings: number;
  ingredients: { id: number; name: string; normalizedName: string; amount: string | null; isBasic: boolean }[];
};

export function RecipeCard({
  match,
  expiringDays,
}: {
  match: RecipeMatch<CardRecipe>;
  /** Скоро портящиеся продукты (название → дней осталось): они выделяются в карточке. */
  expiringDays?: Map<string, number>;
}) {
  const { recipe, haveCount, requiredCount, share, missing } = match;
  const missingSet = new Set(missing.map((i) => i.normalizedName));
  const complete = missing.length === 0;
  const expiringUsed = expiringDays
    ? recipe.ingredients.filter((i) => !i.isBasic && expiringDays.has(i.normalizedName))
    : [];

  return (
    <article className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold">{recipe.title}</h2>
        <span className="text-sm text-stone-500">
          {recipe.timeMinutes} мин · {recipe.servings} порц.
        </span>
      </div>
      <p className="mt-1 text-sm text-stone-600">{recipe.description}</p>

      <div className="mt-3 flex items-center gap-3">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={requiredCount}
          aria-valuenow={haveCount}
          aria-label="Есть ингредиентов"
        >
          <div
            className={`h-full ${complete ? "bg-emerald-500" : "bg-amber-400"}`}
            style={{ width: `${Math.round(share * 100)}%` }}
          />
        </div>
        <span className={`text-sm font-medium ${complete ? "text-emerald-700" : "text-stone-700"}`}>
          {complete ? "Всё есть" : `есть ${haveCount} из ${requiredCount}`}
        </span>
      </div>

      {expiringUsed.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1.5 text-sm">
          <span className="text-stone-500">Использует скоро портящееся:</span>
          {expiringUsed.map((i) => (
            <span key={i.id} className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-medium text-amber-900">
              {i.name.toLowerCase()} · {daysShort(expiringDays!.get(i.normalizedName)!)}
            </span>
          ))}
        </p>
      )}

      {!complete && (
        <p className="mt-2 text-sm">
          <span className="text-stone-500">Не хватает: </span>
          {missing.map((i) => i.name.toLowerCase()).join(", ")}
        </p>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-emerald-700 hover:underline">Ингредиенты и рецепт</summary>
        <ul className="mt-2 space-y-0.5">
          {recipe.ingredients.map((i) => {
            const isMissing = missingSet.has(i.normalizedName);
            return (
              <li
                key={i.id}
                className={isMissing ? "text-stone-400" : expiringDays?.has(i.normalizedName) ? "text-amber-800" : ""}
              >
                {isMissing ? "✗" : "✓"} {i.name}
                {i.amount && <span className="text-stone-500"> — {i.amount}</span>}
              </li>
            );
          })}
        </ul>
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          {recipe.steps.split("\n").map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </details>
    </article>
  );
}

function daysShort(days: number): string {
  if (days === 0) return "сегодня";
  if (days === 1) return "1 день";
  return `${days} дня`;
}
