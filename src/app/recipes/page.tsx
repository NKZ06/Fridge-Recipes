import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { RecipeCard } from "@/components/recipe-card";
import { db } from "@/lib/db";
import { matchRecipes } from "@/lib/matching";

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
    db.product.findMany({ select: { normalizedName: true } }),
  ]);

  if (recipes.length === 0) {
    return (
      <p className="text-stone-500">
        Рецептов пока нет. Загрузите их командой <code>npm run db:seed</code>.
      </p>
    );
  }

  const matches = matchRecipes(recipes, products);
  const readyCount = matches.filter((m) => m.missing.length === 0).length;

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
        </p>
      )}
      <div className="grid gap-4">
        {matches.map((match) => (
          <RecipeCard key={match.recipe.id} match={match} />
        ))}
      </div>
    </>
  );
}
