"use client";

import { useTransition } from "react";
import { refreshPrices } from "@/actions/portfolio-actions";

export function RefreshPricesButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => refreshPrices())}
      className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-50"
    >
      {isPending ? "Actualizando..." : "Actualizar precios"}
    </button>
  );
}
