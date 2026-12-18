/**
 * Заполняет базу рецептами из prisma/recipes.ts.
 * Можно запускать повторно: рецепты и ингредиенты пересоздаются, продукты не трогаются.
 */
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizeName } from "../src/lib/normalize";
import { recipes } from "./recipes";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./prisma/dev.db" });
const db = new PrismaClient({ adapter });

async function main() {
  await db.$transaction(async (tx) => {
    await tx.ingredient.deleteMany();
    await tx.recipe.deleteMany();
    for (const recipe of recipes) {
      await tx.recipe.create({
        data: {
          title: recipe.title,
          description: recipe.description,
          steps: recipe.steps.join("\n"),
          timeMinutes: recipe.timeMinutes,
          servings: recipe.servings,
          ingredients: {
            create: recipe.ingredients.map(([name, amount, isBasic]) => ({
              name,
              normalizedName: normalizeName(name),
              amount: amount ?? null,
              isBasic: isBasic ?? false,
            })),
          },
        },
      });
    }
  });
  console.log(`Добавлено рецептов: ${recipes.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
