"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addTransaction } from "@/actions/portfolio-actions";
import type { ThesisData, TransactionType } from "@/lib/types";
import { TRANSACTION_TYPE_LABELS } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

interface EntryRow {
  symbol: string;
  shares: string;
  pricePerShare: string;
}

interface TransactionFormProps {
  thesis: ThesisData;
  defaultType?: TransactionType;
}

const emptyEntry = (symbol: string): EntryRow => ({
  symbol,
  shares: "",
  pricePerShare: "",
});

export function TransactionForm({ thesis, defaultType = "contribution" }: TransactionFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const symbols = thesis.tickers.map((t) => t.symbol);

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [type, setType] = useState<TransactionType>(defaultType);
  const [note, setNote] = useState("");
  const [entries, setEntries] = useState<EntryRow[]>([emptyEntry(symbols[0])]);

  const estimatedTotal = entries.reduce((sum, entry) => {
    const shares = parseFloat(entry.shares) || 0;
    const price = parseFloat(entry.pricePerShare) || 0;
    return sum + shares * price;
  }, 0);

  function updateEntry(index: number, field: keyof EntryRow, value: string) {
    setEntries((prev) =>
      prev.map((entry, i) => (i === index ? { ...entry, [field]: value } : entry))
    );
  }

  function addRow() {
    setEntries((prev) => [...prev, emptyEntry(symbols[0])]);
  }

  function removeRow(index: number) {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      const result = await addTransaction({
        date,
        type,
        note: note || undefined,
        entries: entries.map((entry) => ({
          symbol: entry.symbol,
          shares: parseFloat(entry.shares),
          pricePerShare: parseFloat(entry.pricePerShare),
        })),
      });

      if (result.success) {
        setSuccess(true);
        setNote("");
        setEntries([emptyEntry(symbols[0])]);
        router.refresh();
      } else {
        setError(result.error ?? "Error desconocido");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Fecha</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Tipo</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Nota (opcional)</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ej: Tramo 1 - entrada 50%"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700">Líneas de compra/venta</h3>
          <button
            type="button"
            onClick={addRow}
            className="text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            + Agregar línea
          </button>
        </div>

        {entries.map((entry, index) => (
          <div key={index} className="grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-slate-500">Ticker</label>
              <select
                value={entry.symbol}
                onChange={(e) => updateEntry(index, "symbol", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm"
              >
                {symbols.map((symbol) => (
                  <option key={symbol} value={symbol}>
                    {symbol}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">Acciones</label>
              <input
                type="number"
                step="0.0001"
                min="0"
                value={entry.shares}
                onChange={(e) => updateEntry(index, "shares", e.target.value)}
                placeholder="0.00"
                required
                className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">Precio por acción</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={entry.pricePerShare}
                onChange={(e) => updateEntry(index, "pricePerShare", e.target.value)}
                placeholder="0.00"
                required
                className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="mb-1 block text-xs text-slate-500">Monto</label>
                <p className="rounded-lg bg-white px-2 py-2 text-sm font-medium tabular-nums">
                  {formatCurrency(
                    (parseFloat(entry.shares) || 0) * (parseFloat(entry.pricePerShare) || 0)
                  )}
                </p>
              </div>
              {entries.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  className="rounded-lg px-2 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
        <span className="text-sm font-medium text-slate-600">Total estimado</span>
        <span className="text-lg font-bold text-slate-900">{formatCurrency(estimatedTotal)}</span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Transacción registrada correctamente.
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 sm:w-auto"
      >
        {isPending ? "Guardando..." : "Registrar transacción"}
      </button>
    </form>
  );
}
