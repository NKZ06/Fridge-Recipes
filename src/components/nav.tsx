import Link from "next/link";

const links = [
  { href: "/products", label: "Мои продукты" },
  { href: "/recipes", label: "Что приготовить" },
];

export function Nav() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <nav className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-emerald-700">
          🥕 Рецепты из холодильника
        </Link>
        <ul className="flex gap-4 text-sm">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-stone-600 hover:text-stone-900">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
