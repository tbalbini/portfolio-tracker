import { getThesisData } from "@/actions/portfolio-actions";
import { TransactionForm } from "@/components/TransactionForm";

export default async function TransaccionesPage() {
  const thesis = await getThesisData();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Transacciones</h2>
        <p className="mt-1 text-slate-500">
          Registra manualmente compras iniciales, aportes mensuales, rebalanceos y ventas.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TransactionForm thesis={thesis} />
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-900">Guía rápida</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <strong>Compra inicial:</strong> primer tramo de entrada (50%, 25%, 25%).
              </li>
              <li>
                <strong>Aporte mensual:</strong> contribución recurrente cada mes.
              </li>
              <li>
                <strong>Rebalanceo:</strong> ajustes manuales de posiciones.
              </li>
              <li>
                <strong>Venta:</strong> reducción o salida de una posición.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
            <h3 className="font-semibold text-blue-900">Distribución sugerida (US$500)</h3>
            <ul className="mt-3 space-y-1 text-sm text-blue-800">
              {Object.entries(thesis.monthlyContribution.distribution).map(([symbol, amount]) => (
                <li key={symbol} className="flex justify-between">
                  <span>{symbol}</span>
                  <span className="font-medium">${amount}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
