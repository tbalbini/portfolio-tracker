import { getTransactionsData } from "@/actions/portfolio-actions";
import { HistoryTable } from "@/components/HistoryTable";
import { StatCard } from "@/components/StatCard";
import { formatCurrency, formatPercentRaw, pnlColor } from "@/lib/format";

export default async function HistorialPage() {
  const { transactions, snapshot } = await getTransactionsData();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Historial</h2>
        <p className="mt-1 text-slate-500">
          Registro cronológico de todas las transacciones del portafolio.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total invertido"
          value={formatCurrency(snapshot.totalInvested)}
        />
        <StatCard
          label="Valor actual"
          value={formatCurrency(snapshot.totalMarketValue)}
        />
        <StatCard
          label="P&L no realizado"
          value={formatCurrency(snapshot.totalUnrealizedPnL)}
          subValue={formatPercentRaw(snapshot.totalUnrealizedPnLPercent)}
          valueClassName={pnlColor(snapshot.totalUnrealizedPnL)}
        />
      </div>

      <HistoryTable transactions={transactions} />
    </div>
  );
}
