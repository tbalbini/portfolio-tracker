import type { PositionSnapshot } from "@/lib/types";
import {
  formatCurrency,
  formatPercentRaw,
  formatShares,
  pnlColor,
} from "@/lib/format";
import { WeightBar } from "./WeightBar";

export function PositionsTable({ positions }: { positions: PositionSnapshot[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Ticker</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600">Acciones</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600">Precio</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600">Valor</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600">P&L</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-600 min-w-[180px]">Peso vs objetivo</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {positions.map((position) => (
            <tr key={position.symbol} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <div className="font-semibold text-slate-900">{position.symbol}</div>
                <div className="text-xs text-slate-500">{position.role}</div>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatShares(position.shares)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatCurrency(position.currentPrice)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums font-medium">
                {formatCurrency(position.marketValue)}
              </td>
              <td className={`px-4 py-3 text-right tabular-nums ${pnlColor(position.unrealizedPnL)}`}>
                <div>{formatCurrency(position.unrealizedPnL)}</div>
                <div className="text-xs">
                  {formatPercentRaw(position.unrealizedPnLPercent)}
                </div>
              </td>
              <td className="px-4 py-3">
                <WeightBar
                  current={position.currentWeight}
                  target={position.targetWeight}
                  deviation={position.weightDeviation}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
