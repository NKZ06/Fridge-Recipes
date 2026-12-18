"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { UNITS } from "@/lib/units";
import { addProduct, type FormState } from "./actions";

export function ProductForm({ suggestions }: { suggestions: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addProduct, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      formRef.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      // Отправляем вручную, чтобы React не очищал поля формы при ошибке проверки.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => action(formData));
      }}
      className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto_auto] sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm">
        Продукт
        <input
          name="name"
          required
          maxLength={100}
          list="ingredient-suggestions"
          placeholder="Например, яйца"
          autoComplete="off"
          className="rounded border border-stone-300 px-2 py-1.5"
        />
        <datalist id="ingredient-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Количество
        <input
          name="quantity"
          type="number"
          min="0"
          step="any"
          defaultValue={1}
          required
          className="rounded border border-stone-300 px-2 py-1.5"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Единица
        <select name="unit" defaultValue="шт" className="rounded border border-stone-300 px-2 py-1.5">
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Годен до
        <input name="expiresAt" type="date" className="rounded border border-stone-300 px-2 py-1.5" />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-emerald-600 px-4 py-1.5 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Добавляю…" : "Добавить"}
      </button>
      {state.error && <p className="text-sm text-red-600 sm:col-span-5">{state.error}</p>}
    </form>
  );
}
