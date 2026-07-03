"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteTransaction } from "@/actions/portfolio-actions";
import type { Transaction } from "@/lib/types";
import { TRANSACTION_TYPE_LABELS } from "@/lib/types";
import { formatCurrency, formatDate, formatShares } from "@/lib/format";

interface HistoryTableProps {
  transactions: Transaction[];
}

export function HistoryTable({ transactions }: HistoryTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta transacción? Se recalculará el portafolio.")) return;

    startTransition(async () => {
      await deleteTransaction(id);
      router.refresh();
    });
  }

  if (transactions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        No hay transacciones registradas. Ve a Transacciones para registrar tu primera compra.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {transactions.map((tx) => (
        <div
          key={tx.id}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {TRANSACTION_TYPE_LABELS[tx.type]}
                </span>
                <span className="text-sm text-slate-500">{formatDate(tx.date)}</span>
              </div>
              {tx.note && <p className="mt-1 text-sm text-slate-600">{tx.note}</p>}
            </div>
            <button
              type="button"
              onClick={() => handleDelete(tx.id)}
              disabled={isPending}
              className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
            >
              Eliminar
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-2 pr-4">Ticker</th>
                  <th className="pb-2 pr-4 text-right">Acciones</th>
                  <th className="pb-2 pr-4 text-right">Precio</th>
                  <th className="pb-2 text-right">Monto</th>
                </tr>
              </thead>
              <tbody>
                {tx.entries.map((entry, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="py-2 pr-4 font-medium">{entry.symbol}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {formatShares(entry.shares)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {formatCurrency(entry.pricePerShare)}
                    </td>
                    <td className="py-2 text-right tabular-nums font-medium">
                      {formatCurrency(entry.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex justify-end text-sm">
            <span className="text-slate-500">Efectivo: </span>
            <span
              className={`ml-1 font-medium ${tx.cashChange >= 0 ? "text-emerald-600" : "text-slate-900"}`}
            >
              {tx.cashChange >= 0 ? "+" : ""}
              {formatCurrency(tx.cashChange)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
