import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { expiryLabel, expiryStatus, SOON_DAYS, today, type ExpiryStatus } from "@/lib/expiry";
import { deleteProduct, updateQuantity } from "./actions";
import { ProductForm } from "./product-form";

export const metadata = { title: "Мои продукты · Рецепты из холодильника" };

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Мои продукты</h1>
      <Suspense fallback={<p className="text-stone-500">Загрузка…</p>}>
        <ProductsSection />
      </Suspense>
    </div>
  );
}

async function ProductsSection() {
  // better-sqlite3 синхронный: без этого запрос выполнится один раз при сборке.
  await connection();
  const [products, ingredientNames] = await Promise.all([
    db.product.findMany(),
    db.ingredient.findMany({ select: { name: true }, distinct: ["normalizedName"] }),
  ]);

  // Сначала продукты с ближайшим сроком, без срока — в конце.
  products.sort((a, b) => {
    const ta = a.expiresAt?.getTime() ?? Infinity;
    const tb = b.expiresAt?.getTime() ?? Infinity;
    return ta - tb || a.name.localeCompare(b.name, "ru");
  });
  const todayDate = today();
  const statusOf = (expiresAt: Date | null) => expiryStatus(expiresAt, todayDate);
  const soonCount = products.filter((p) => statusOf(p.expiresAt) === "soon").length;
  const expiredCount = products.filter((p) => statusOf(p.expiresAt) === "expired").length;
  const suggestions = ingredientNames.map((i) => i.name).sort((a, b) => a.localeCompare(b, "ru"));

  return (
    <>
      <ProductForm suggestions={suggestions} />
      {(soonCount > 0 || expiredCount > 0) && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {soonCount > 0 && (
            <p>
              Скоро испортятся (в ближайшие {SOON_DAYS} дня): <strong>{soonCount}</strong>.{" "}
              <Link href="/recipes#use-first" className="underline">
                Что из них приготовить
              </Link>
            </p>
          )}
          {expiredCount > 0 && (
            <p className="text-red-700">
              Срок уже истёк: <strong>{expiredCount}</strong>. Проверьте их и удалите, если испортились.
            </p>
          )}
        </div>
      )}
      {products.length === 0 ? (
        <p className="text-stone-500">Пока пусто. Добавьте, что есть в холодильнике.</p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {products.map((p) => (
            <li
              key={p.id}
              className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${ROW_STYLE[statusOf(p.expiresAt)]}`}
            >
              <div className="min-w-40 flex-1">
                <div className="font-medium">{p.name}</div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-stone-500">
                  {p.expiresAt ? `годен до ${formatDate(p.expiresAt)}` : "срок не указан"}
                  {p.expiresAt && (statusOf(p.expiresAt) === "soon" || statusOf(p.expiresAt) === "expired") && (
                    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${BADGE_STYLE[statusOf(p.expiresAt)]}`}>
                      {expiryLabel(p.expiresAt, todayDate)}
                    </span>
                  )}
                </div>
              </div>
              <form action={updateQuantity} className="flex items-center gap-2">
                <input type="hidden" name="id" value={p.id} />
                <input
                  name="quantity"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={p.quantity}
                  aria-label={`Количество: ${p.name}`}
                  className="w-20 rounded border border-stone-300 px-2 py-1 text-right"
                />
                <span className="w-6 text-sm text-stone-600">{p.unit}</span>
                <button type="submit" className="text-sm text-emerald-700 hover:underline">
                  Сохранить
                </button>
              </form>
              <form action={deleteProduct}>
                <input type="hidden" name="id" value={p.id} />
                <button
                  type="submit"
                  className="text-sm text-red-600 hover:underline"
                  aria-label={`Удалить ${p.name}`}
                >
                  Удалить
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const ROW_STYLE: Record<ExpiryStatus, string> = {
  none: "",
  ok: "",
  soon: "bg-amber-50",
  expired: "bg-red-50",
};

const BADGE_STYLE: Record<ExpiryStatus, string> = {
  none: "",
  ok: "",
  soon: "bg-amber-200 text-amber-900",
  expired: "bg-red-200 text-red-900",
};
