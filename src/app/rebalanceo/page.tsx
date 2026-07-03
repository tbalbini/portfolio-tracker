import { getRebalanceData } from "@/actions/portfolio-actions";
import { RebalanceCalculator } from "@/components/RebalanceCalculator";

interface PageProps {
  searchParams: Promise<{ amount?: string; adbeDip?: string }>;
}

export default async function RebalanceoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const amount = params.amount ? parseFloat(params.amount) : undefined;
  const adbeDipMode = params.adbeDip === "true";

  const data = await getRebalanceData(amount, adbeDipMode);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Rebalanceo y aportes</h2>
        <p className="mt-1 text-slate-500">
          Alertas de la tesis y sugerencia de distribución mensual sin vender posiciones.
        </p>
      </div>

      <RebalanceCalculator
        initialAmount={data.plan.total}
        initialPlan={data.plan}
        alerts={data.alerts}
      />
    </div>
  );
}
