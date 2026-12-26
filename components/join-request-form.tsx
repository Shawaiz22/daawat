"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  joinRequestSchema,
  type JoinRequestInput,
} from "@/lib/validators";

export function JoinRequestForm({ inviteCode }: { inviteCode: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<JoinRequestInput>({
    resolver: zodResolver(joinRequestSchema),
    defaultValues: {
      consent: false as unknown as true,
      dishName: "",
      dishCategory: "main",
      dishNote: "",
    },
  });

  async function onSubmit(values: JoinRequestInput) {
    setServerError(null);
    const res = await fetch(`/api/join/${inviteCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(data.error || "Could not send request");
      return;
    }

    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950">
        <p className="font-semibold">Before you join</p>
        <p className="mt-1">
          We store your name, email, profile photo, dish, and uploaded pictures.
          Approved guests and the host can see your name, photo, dish, and
          pictures.
        </p>
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 font-medium">
          <input
            type="checkbox"
            {...register("consent")}
            className="mt-0.5 h-4 w-4 rounded border-amber-900/30 accent-emerald-900"
          />
          <span>I agree to share these details with this party</span>
        </label>
        {errors.consent ? (
          <p className="mt-1 text-rose-700">{errors.consent.message}</p>
        ) : null}
      </div>

      <div>
        <label className="block text-sm font-medium text-emerald-950">
          What dish are you bringing?
        </label>
        <input
          type="text"
          placeholder="Chicken Biryani"
          {...register("dishName")}
          className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
        />
        {errors.dishName ? (
          <p className="mt-1 text-xs text-rose-700">{errors.dishName.message}</p>
        ) : null}
      </div>

      <div>
        <label className="block text-sm font-medium text-emerald-950">
          Category
        </label>
        <select
          {...register("dishCategory")}
          className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
        >
          {DISH_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {DISH_CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-emerald-950">
          Dish note (optional)
        </label>
        <input
          type="text"
          placeholder="Medium spice, serves 6"
          {...register("dishNote")}
          className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
        />
        {errors.dishNote ? (
          <p className="mt-1 text-xs text-rose-700">{errors.dishNote.message}</p>
        ) : null}
      </div>

      {serverError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          {serverError}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full cursor-pointer rounded-2xl bg-emerald-900 px-5 py-3.5 text-sm font-semibold text-amber-50 shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
      >
        {isSubmitting ? "Sending request..." : "Request to join"}
      </button>
    </form>
  );
}
