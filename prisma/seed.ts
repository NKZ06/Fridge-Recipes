/**
 * Заполняет базу рецептами из prisma/recipes.ts.
 * Можно запускать повторно: рецепты и ингредиенты пересоздаются, продукты не трогаются.
 */
import "dotenv/config";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../src/generated/prisma/client";
import { getDatabaseConfig } from "../src/lib/db-config";
import { normalizeName } from "../src/lib/normalize";
import { recipes } from "./recipes";

const config = getDatabaseConfig();
const adapter = new PrismaLibSql(config);
const db = new PrismaClient({ adapter });

async function main() {
  // Без интерактивной транзакции: так seed одинаково работает с локальным файлом и с Turso по сети.
  await db.ingredient.deleteMany();
  await db.recipe.deleteMany();
  for (const recipe of recipes) {
    await db.recipe.create({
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
  const target = config.url.startsWith("file:") ? config.url : new URL(config.url).host;
  console.log(`Добавлено рецептов: ${recipes.length} (база: ${target})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
