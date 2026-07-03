"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ContributionPlan, RebalanceAlert } from "@/lib/types";
import { AlertPanel } from "@/components/AlertPanel";
import { formatCurrency } from "@/lib/format";

interface RebalanceCalculatorProps {
  initialAmount: number;
  initialPlan: ContributionPlan;
  alerts: RebalanceAlert[];
}

export function RebalanceCalculator({
  initialAmount,
  initialPlan,
  alerts,
}: RebalanceCalculatorProps) {
  const router = useRouter();
  const [amount, setAmount] = useState(initialAmount);
  const [adbeDipMode, setAdbeDipMode] = useState(initialPlan.mode === "adbe_dip");
  const plan = initialPlan;
  const [isPending, startTransition] = useTransition();

  function recalculate() {
    startTransition(async () => {
      const params = new URLSearchParams({
        amount: String(amount),
        adbeDip: String(adbeDipMode),
      });
      router.push(`/rebalanceo?${params.toString()}`);
    });
  }

  const blockedSymbols = new Set(
    plan.suggestions.filter((s) => s.blocked).map((s) => s.symbol)
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Calculadora de aportes</h3>
        <p className="mt-1 text-sm text-slate-500">
          ¿Cuánto aportar a cada acción este mes según la tesis?
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Monto a aportar (USD)
            </label>
            <input
              type="number"
              min="0"
              step="50"
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={adbeDipMode}
                onChange={(e) => setAdbeDipMode(e.target.checked)}
                className="rounded border-slate-300"
              />
              Modo ADBE en caída (125/100/175/50/50)
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={recalculate}
          disabled={isPending}
          className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {isPending ? "Calculando..." : "Recalcular sugerencia"}
        </button>
      </div>

      {blockedSymbols.size > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            No aportar este mes a: {Array.from(blockedSymbols).join(", ")}
          </p>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Ticker</th>
              <th className="px-4 py-3 text-right font-semibold text-slate-600">Monto sugerido</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Razón</th>
              <th className="px-4 py-3 text-center font-semibold text-slate-600">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {plan.suggestions.map((suggestion) => (
              <tr
                key={suggestion.symbol}
                className={suggestion.blocked ? "bg-red-50/50" : "hover:bg-slate-50"}
              >
                <td className="px-4 py-3 font-semibold">{suggestion.symbol}</td>
                <td className="px-4 py-3 text-right tabular-nums font-medium">
                  {formatCurrency(suggestion.amount)}
                </td>
                <td className="px-4 py-3 text-slate-600">{suggestion.reason}</td>
                <td className="px-4 py-3 text-center">
                  {suggestion.blocked ? (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                      Bloqueado
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      Aportar
                    </span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="bg-slate-50 font-semibold">
              <td className="px-4 py-3">Total</td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatCurrency(plan.suggestions.reduce((sum, s) => sum + s.amount, 0))}
              </td>
              <td colSpan={2} />
            </tr>
          </tbody>
        </table>
      </div>

      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Alertas activas</h3>
        <AlertPanel alerts={alerts} />
      </section>
    </div>
  );
}
