import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { RecipeCard, type CardRecipe } from "@/components/recipe-card";
import { db } from "@/lib/db";
import { daysLeft, expiryStatus, SOON_DAYS, today, withoutExpired } from "@/lib/expiry";
import { ALMOST_MAX_MISSING, groupRecipes, matchRecipes, type GroupedMatch } from "@/lib/matching";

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

  const expiring = usable.filter((p) => expiryStatus(p.expiresAt, todayDate) === "soon");
  // Название → сколько дней осталось (если продукт записан несколько раз, берём самый срочный).
  const expiringDays = new Map<string, number>();
  for (const p of expiring) {
    const days = daysLeft(p.expiresAt!, todayDate);
    expiringDays.set(p.normalizedName, Math.min(days, expiringDays.get(p.normalizedName) ?? days));
  }
  const { cookNow, almost, rest } = groupRecipes(matches, expiringDays);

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
        <div className="space-y-1 text-sm text-stone-600">
          <p>
            Соль, перец, растительное масло и вода считаются имеющимися.
            {expiredCount > 0 && ` Просроченные продукты (${expiredCount}) не учитываются.`}
          </p>
          {expiring.length > 0 && (
            <p className="text-amber-900">
              В ближайшие {SOON_DAYS} дня испортятся:{" "}
              {[...new Set(expiring.map((p) => p.name.toLowerCase()))].join(", ")}. Рецепты с самыми срочными из них стоят первыми.
            </p>
          )}
        </div>
      )}

      <RecipeSection
        id="cook-now"
        title="Готовим сейчас"
        hint="Все ингредиенты есть."
        tone="green"
        items={cookNow}
        empty="Пока нет рецептов, для которых есть всё. Загляните в «Почти готово»."
        expiringDays={expiringDays}
      />
      <RecipeSection
        id="almost"
        title="Почти готово"
        hint={`Не хватает 1–${ALMOST_MAX_MISSING} ингредиентов.`}
        tone="amber"
        items={almost}
        empty="Нет рецептов, где не хватает одного-двух ингредиентов."
        expiringDays={expiringDays}
      />
      <RecipeSection
        id="all"
        title="Все рецепты"
        hint={`Остальные: не хватает больше ${ALMOST_MAX_MISSING} ингредиентов.`}
        tone="plain"
        items={rest}
        empty="Все рецепты уже показаны выше."
        collapsed
        expiringDays={expiringDays}
      />
    </>
  );
}

const TONE = {
  green: "border-emerald-200 bg-emerald-50/60",
  amber: "border-amber-200 bg-amber-50/60",
  plain: "border-stone-200 bg-white",
} as const;

function RecipeSection({
  id,
  title,
  hint,
  tone,
  items,
  empty,
  expiringDays,
  collapsed = false,
}: {
  id: string;
  title: string;
  hint: string;
  tone: keyof typeof TONE;
  items: GroupedMatch<CardRecipe>[];
  empty: string;
  expiringDays: Map<string, number>;
  /** Показать блок свёрнутым: список раскрывается по клику на заголовок. */
  collapsed?: boolean;
}) {
  const heading = (
    <>
      <h2 className="text-lg font-semibold">
        {title} <span className="font-normal text-stone-500">· {items.length}</span>
      </h2>
      <span className="text-sm text-stone-500">{hint}</span>
    </>
  );
  const body =
    items.length > 0 ? (
      <div className="grid gap-4">
        {items.map((match) => (
          <RecipeCard key={match.recipe.id} match={match} expiringDays={expiringDays} />
        ))}
      </div>
    ) : (
      <p className="text-sm text-stone-600">{empty}</p>
    );

  if (collapsed) {
    return (
      <details id={id} className={`group rounded-xl border p-4 ${TONE[tone]}`}>
        <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 [&::-webkit-details-marker]:hidden">
          <span className="inline-block w-3 text-sm text-stone-500 transition-transform group-open:rotate-90" aria-hidden>
            ▶
          </span>
          {heading}
          <span className="text-sm text-emerald-700 group-open:hidden">Показать</span>
          <span className="hidden text-sm text-emerald-700 group-open:inline">Скрыть</span>
        </summary>
        <div className="mt-3">{body}</div>
      </details>
    );
  }

  return (
    <section id={id} className={`space-y-3 rounded-xl border p-4 ${TONE[tone]}`}>
      <div className="flex flex-wrap items-baseline gap-x-3">{heading}</div>
      {body}
    </section>
  );
}
