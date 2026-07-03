import { cn } from "@/lib/format";

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  valueClassName?: string;
}

export function StatCard({ label, value, subValue, valueClassName }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold text-slate-900", valueClassName)}>{value}</p>
      {subValue && <p className="mt-1 text-sm text-slate-500">{subValue}</p>}
    </div>
  );
}
