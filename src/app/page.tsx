import { getDashboardData } from "@/actions/portfolio-actions";
import { AlertPanel } from "@/components/AlertPanel";
import { PositionsTable } from "@/components/PositionsTable";
import { RefreshPricesButton } from "@/components/RefreshPricesButton";
import { StatCard } from "@/components/StatCard";
import {
  formatCurrency,
  formatDate,
  formatPercentRaw,
  pnlColor,
} from "@/lib/format";

export default async function DashboardPage() {
  const { snapshot, alerts, nextReview, nextRebalance } = await getDashboardData();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
          <p className="mt-1 text-slate-500">
            Vista general del portafolio vs tesis de inversión
            {snapshot.lastPriceUpdate && (
              <> · Precios al {formatDate(snapshot.lastPriceUpdate)}</>
            )}
          </p>
        </div>
        <RefreshPricesButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Valor total"
          value={formatCurrency(snapshot.totalMarketValue)}
          subValue={`Efectivo: ${formatCurrency(snapshot.cash)}`}
        />
        <StatCard
          label="Total invertido"
          value={formatCurrency(snapshot.totalInvested)}
        />
        <StatCard
          label="P&L no realizado"
          value={formatCurrency(snapshot.totalUnrealizedPnL)}
          subValue={formatPercentRaw(snapshot.totalUnrealizedPnLPercent)}
          valueClassName={pnlColor(snapshot.totalUnrealizedPnL)}
        />
        <StatCard
          label="Próxima revisión"
          value={formatDate(nextReview)}
          subValue={`Rebalanceo: ${formatDate(nextRebalance)}`}
        />
      </div>

      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Alertas de la tesis</h3>
        <AlertPanel alerts={alerts} />
      </section>

      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Posiciones</h3>
        <PositionsTable positions={snapshot.positions} />
      </section>
    </div>
  );
}
