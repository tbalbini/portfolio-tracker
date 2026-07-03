import { cn, formatPercent } from "@/lib/format";

interface WeightBarProps {
  current: number;
  target: number;
  deviation: number;
}

export function WeightBar({ current, target, deviation }: WeightBarProps) {
  const absDeviation = Math.abs(deviation);
  const barColor =
    absDeviation > 0.05
      ? deviation > 0
        ? "bg-amber-500"
        : "bg-blue-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-slate-500">
        <span>Actual {formatPercent(current)}</span>
        <span>Obj. {formatPercent(target)}</span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn("absolute left-0 top-0 h-full rounded-full transition-all", barColor)}
          style={{ width: `${Math.min(current * 100, 100)}%` }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-slate-700"
          style={{ left: `${Math.min(target * 100, 100)}%` }}
        />
      </div>
      <p
        className={cn(
          "text-xs font-medium",
          absDeviation > 0.05 ? "text-amber-600" : "text-emerald-600"
        )}
      >
        {deviation >= 0 ? "+" : ""}
        {(deviation * 100).toFixed(1)}pp
      </p>
    </div>
  );
}
