import Link from "next/link";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/transacciones", label: "Transacciones" },
  { href: "/rebalanceo", label: "Rebalanceo" },
  { href: "/historial", label: "Historial" },
  { href: "/tesis", label: "Tesis" },
];

export function Nav() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Stock Portfolio
          </p>
          <h1 className="text-lg font-bold text-slate-900">Gestión de Tesis</h1>
        </div>
        <nav className="flex flex-wrap gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
