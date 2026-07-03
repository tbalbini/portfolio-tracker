import type { RebalanceAlert } from "@/lib/types";
import { cn } from "@/lib/format";

const severityStyles: Record<RebalanceAlert["severity"], string> = {
  info: "border-blue-200 bg-blue-50 text-blue-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  critical: "border-red-200 bg-red-50 text-red-900",
};

const severityLabels: Record<RebalanceAlert["severity"], string> = {
  info: "Info",
  warning: "Atención",
  critical: "Crítico",
};

export function AlertPanel({ alerts }: { alerts: RebalanceAlert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="font-medium text-emerald-800">Sin alertas activas</p>
        <p className="mt-1 text-sm text-emerald-700">
          El portafolio está dentro de los parámetros de la tesis.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className={cn("rounded-xl border p-4", severityStyles[alert.severity])}
        >
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold uppercase">
              {severityLabels[alert.severity]}
            </span>
            <h3 className="font-semibold">{alert.title}</h3>
          </div>
          <p className="mt-2 text-sm opacity-90">{alert.message}</p>
        </div>
      ))}
    </div>
  );
}
