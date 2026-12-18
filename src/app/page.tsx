import Link from "next/link";

export default function Home() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Что приготовить из того, что есть дома</h1>
      <p className="text-stone-600">
        Запишите продукты из холодильника, и приложение подскажет, какие блюда можно
        приготовить, чего не хватает и что стоит съесть в первую очередь.
      </p>
      <Link
        href="/products"
        className="inline-block rounded bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700"
      >
        Мои продукты
      </Link>{" "}
      <Link
        href="/recipes"
        className="inline-block rounded border border-emerald-600 px-4 py-2 font-medium text-emerald-700 hover:bg-emerald-50"
      >
        Что приготовить
      </Link>
    </div>
  );
}
