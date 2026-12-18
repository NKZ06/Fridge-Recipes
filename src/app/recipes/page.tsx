import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { RecipeCard } from "@/components/recipe-card";
import { db } from "@/lib/db";
import { expiryStatus, SOON_DAYS, today, withoutExpired } from "@/lib/expiry";
import { matchRecipes, recommendForExpiring } from "@/lib/matching";

export const metadata = { title: "Что приготовить · Рецепты из холодильника" };

export default function RecipesPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Что приготовить</h1>
      <Suspense fallback={<p className="text-stone-500">Загрузка…</p>}>
        <RecipesSection />
      </Suspense>
    </div>
  );
}

async function RecipesSection() {
  // better-sqlite3 синхронный: без этого запрос выполнится один раз при сборке.
  await connection();
  const [recipes, products] = await Promise.all([
    db.recipe.findMany({ include: { ingredients: { orderBy: { id: "asc" } } } }),
    db.product.findMany({ select: { name: true, normalizedName: true, expiresAt: true } }),
  ]);

  if (recipes.length === 0) {
    return (
      <p className="text-stone-500">
        Рецептов пока нет. Загрузите их командой <code>npm run db:seed</code>.
      </p>
    );
  }

  const todayDate = today();
  // Просроченные продукты в подборе не участвуют.
  const usable = withoutExpired(products, todayDate);
  const expiredCount = products.length - usable.length;
  const matches = matchRecipes(recipes, usable);
  const readyCount = matches.filter((m) => m.missing.length === 0).length;

  const expiring = products.filter((p) => expiryStatus(p.expiresAt, todayDate) === "soon");
  const expiringNames = new Set(expiring.map((p) => p.normalizedName));
  const useFirst = recommendForExpiring(matches, expiringNames).slice(0, USE_FIRST_LIMIT);

  return (
    <>
      {products.length === 0 ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Вы ещё не добавили продукты.{" "}
          <Link href="/products" className="underline">
            Добавьте, что есть дома
          </Link>
          , и рецепты отсортируются по тому, что можно приготовить.
        </p>
      ) : (
        <p className="text-stone-600">
          Можно приготовить прямо сейчас: <strong>{readyCount}</strong> из {matches.length}. Соль, перец,
          растительное масло и вода считаются имеющимися.
          {expiredCount > 0 && ` Просроченные продукты (${expiredCount}) не учитываются.`}
        </p>
      )}
      {expiring.length > 0 && (
        <section id="use-first" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <h2 className="text-lg font-semibold text-amber-900">Используйте в первую очередь</h2>
          <p className="text-sm text-amber-900">
            В ближайшие {SOON_DAYS} дня испортятся: {[...new Set(expiring.map((p) => p.name.toLowerCase()))].join(", ")}.
          </p>
          {useFirst.length > 0 ? (
            <div className="grid gap-4">
              {useFirst.map(({ match }) => (
                <RecipeCard key={match.recipe.id} match={match} expiringNames={expiringNames} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-600">Среди рецептов нет блюд с этими продуктами.</p>
          )}
        </section>
      )}
      {expiring.length > 0 && <h2 className="text-lg font-semibold">Все рецепты</h2>}
      <div className="grid gap-4">
        {matches.map((match) => (
          <RecipeCard key={match.recipe.id} match={match} expiringNames={expiringNames} />
        ))}
      </div>
    </>
  );
}

/** Сколько рецептов показывать в блоке «Используйте в первую очередь». */
const USE_FIRST_LIMIT = 5;
