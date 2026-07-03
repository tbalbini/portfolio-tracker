"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { exportDataJson, updateThesis, updateTickerThesisStatus } from "@/actions/portfolio-actions";
import type { ThesisData, ThesisStatus } from "@/lib/types";
import { formatPercent } from "@/lib/format";

interface ThesisEditorProps {
  initialThesis: ThesisData;
}

const STATUS_LABELS: Record<ThesisStatus, string> = {
  active: "Activa",
  review: "En revisión",
  broken: "Rota",
};

export function ThesisEditor({ initialThesis }: ThesisEditorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [thesis, setThesis] = useState(initialThesis);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const weightSum = thesis.tickers.reduce((sum, t) => sum + t.targetWeight, 0);

  function updateTicker(index: number, field: string, value: string | number | undefined) {
    setThesis((prev) => ({
      ...prev,
      tickers: prev.tickers.map((t, i) =>
        i === index ? { ...t, [field]: value } : t
      ),
    }));
  }

  function updateDistribution(symbol: string, value: number) {
    setThesis((prev) => ({
      ...prev,
      monthlyContribution: {
        ...prev.monthlyContribution,
        distribution: {
          ...prev.monthlyContribution.distribution,
          [symbol]: value,
        },
      },
    }));
  }

  function handleSave() {
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      const result = await updateThesis(thesis);
      if (result.success) {
        setSuccess(true);
        router.refresh();
      } else {
        setError(result.error ?? "Error al guardar");
      }
    });
  }

  function handleStatusChange(symbol: string, status: ThesisStatus) {
    startTransition(async () => {
      await updateTickerThesisStatus(symbol, status);
      setThesis((prev) => ({
        ...prev,
        tickers: prev.tickers.map((t) =>
          t.symbol === symbol ? { ...t, thesisStatus: status } : t
        ),
      }));
      router.refresh();
    });
  }

  function handleExport() {
    startTransition(async () => {
      const json = await exportDataJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `portfolio-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {isPending ? "Guardando..." : "Guardar cambios"}
        </button>
        <button
          type="button"
          onClick={handleExport}
          disabled={isPending}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Exportar backup JSON
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Tesis actualizada correctamente.
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Pesos objetivo y límites</h3>
        <p className="mt-1 text-sm text-slate-500">
          Suma actual: {(weightSum * 100).toFixed(1)}% {Math.abs(weightSum - 1) > 0.01 && "(debe ser 100%)"}
        </p>

        <div className="mt-4 space-y-4">
          {thesis.tickers.map((ticker, index) => (
            <div
              key={ticker.symbol}
              className="grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 lg:grid-cols-6"
            >
              <div>
                <p className="text-lg font-bold text-slate-900">{ticker.symbol}</p>
                <p className="text-xs text-slate-500">{ticker.role}</p>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Peso objetivo (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={(ticker.targetWeight * 100).toFixed(1)}
                  onChange={(e) =>
                    updateTicker(index, "targetWeight", parseFloat(e.target.value) / 100)
                  }
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Máximo (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={(ticker.maxWeight * 100).toFixed(1)}
                  onChange={(e) =>
                    updateTicker(index, "maxWeight", parseFloat(e.target.value) / 100)
                  }
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Mínimo (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={ticker.minWeight ? (ticker.minWeight * 100).toFixed(1) : ""}
                  onChange={(e) =>
                    updateTicker(
                      index,
                      "minWeight",
                      e.target.value ? parseFloat(e.target.value) / 100 : undefined
                    )
                  }
                  placeholder="—"
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Estado de tesis</label>
                <select
                  value={ticker.thesisStatus ?? "active"}
                  onChange={(e) =>
                    handleStatusChange(ticker.symbol, e.target.value as ThesisStatus)
                  }
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <p className="text-sm text-slate-600">
                  Objetivo: {formatPercent(ticker.targetWeight)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Aporte mensual</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Total mensual (USD)</label>
            <input
              type="number"
              min="0"
              step="50"
              value={thesis.monthlyContribution.total}
              onChange={(e) =>
                setThesis((prev) => ({
                  ...prev,
                  monthlyContribution: {
                    ...prev.monthlyContribution,
                    total: parseFloat(e.target.value) || 0,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {thesis.tickers.map((ticker) => (
            <div key={ticker.symbol}>
              <label className="mb-1 block text-xs text-slate-500">{ticker.symbol} (USD)</label>
              <input
                type="number"
                min="0"
                step="25"
                value={thesis.monthlyContribution.distribution[ticker.symbol] ?? 0}
                onChange={(e) =>
                  updateDistribution(ticker.symbol, parseFloat(e.target.value) || 0)
                }
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Reglas de rebalanceo</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-slate-500">Umbral desviación (%)</label>
            <input
              type="number"
              step="0.5"
              value={(thesis.rules.deviationThreshold * 100).toFixed(1)}
              onChange={(e) =>
                setThesis((prev) => ({
                  ...prev,
                  rules: {
                    ...prev.rules,
                    deviationThreshold: parseFloat(e.target.value) / 100,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Máx. posición única (%)</label>
            <input
              type="number"
              step="1"
              value={(thesis.rules.globalMaxSinglePosition * 100).toFixed(0)}
              onChange={(e) =>
                setThesis((prev) => ({
                  ...prev,
                  rules: {
                    ...prev.rules,
                    globalMaxSinglePosition: parseFloat(e.target.value) / 100,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Revisión (meses)</label>
            <input
              type="number"
              min="1"
              value={thesis.rules.reviewFrequencyMonths}
              onChange={(e) =>
                setThesis((prev) => ({
                  ...prev,
                  rules: {
                    ...prev.rules,
                    reviewFrequencyMonths: parseInt(e.target.value) || 3,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Rebalanceo (meses)</label>
            <input
              type="number"
              min="1"
              value={thesis.rules.rebalanceFrequencyMonths}
              onChange={(e) =>
                setThesis((prev) => ({
                  ...prev,
                  rules: {
                    ...prev.rules,
                    rebalanceFrequencyMonths: parseInt(e.target.value) || 6,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
