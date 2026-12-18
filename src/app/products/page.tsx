import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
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
  const suggestions = ingredientNames.map((i) => i.name).sort((a, b) => a.localeCompare(b, "ru"));

  return (
    <>
      <ProductForm suggestions={suggestions} />
      {products.length === 0 ? (
        <p className="text-stone-500">Пока пусто. Добавьте, что есть в холодильнике.</p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {products.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-40 flex-1">
                <div className="font-medium">{p.name}</div>
                <div className="text-sm text-stone-500">
                  {p.expiresAt ? `годен до ${formatDate(p.expiresAt)}` : "срок не указан"}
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
