"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { parseDateInput } from "@/lib/dates";
import { normalizeName } from "@/lib/normalize";
import { isUnit } from "@/lib/units";

export type FormState = { error?: string; ok?: boolean };

function parseQuantity(raw: FormDataEntryValue | null): number | null {
  const value = Number(String(raw ?? "").replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export async function addProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").replace(/\s+/g, " ").trim();
  const quantity = parseQuantity(formData.get("quantity"));
  const unit = String(formData.get("unit") ?? "");
  const expiresRaw = String(formData.get("expiresAt") ?? "");

  if (!name) return { error: "Введите название продукта." };
  if (name.length > 100) return { error: "Название слишком длинное." };
  if (quantity === null) return { error: "Количество должно быть больше нуля." };
  if (!isUnit(unit)) return { error: "Выберите единицу измерения." };

  const expiresAt = expiresRaw ? parseDateInput(expiresRaw) : null;
  if (expiresRaw && !expiresAt) return { error: "Некорректная дата срока годности." };

  await db.product.create({
    data: { name, normalizedName: normalizeName(name), quantity, unit, expiresAt },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateQuantity(formData: FormData) {
  const id = Number(formData.get("id"));
  const quantity = parseQuantity(formData.get("quantity"));
  if (!Number.isInteger(id) || quantity === null) return;
  await db.product.update({ where: { id }, data: { quantity } });
  revalidatePath("/", "layout");
}

export async function deleteProduct(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await db.product.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
}
