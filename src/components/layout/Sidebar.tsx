"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Role } from "@/lib/rbac";

type NavItem = {
  href: string;
  label: string;
  adminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/estoque", label: "Sincronização de Estoque" },
  { href: "/fotos", label: "Sincronização de Fotos" },
  { href: "/historico", label: "Histórico e Logs" },
  { href: "/alertas", label: "Alertas" },
  { href: "/configuracoes", label: "Configurações", adminOnly: true }
];

export function Sidebar({
  role,
  userName,
  alertsCount = 0
}: {
  role: Role;
  userName: string;
  alertsCount?: number;
}) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-[248px] shrink-0 flex-col bg-wine px-[18px] py-7 sticky top-0">
      <div className="border-b border-wine-border px-2.5 pb-6">
        <p className="font-serif text-[22px] italic text-cream-50">Mari Boutique</p>
        <p className="text-[10px] uppercase tracking-[0.12em] text-coral-light">Software</p>
        <p className="mt-0.5 font-serif text-[13px] uppercase tracking-[0.2em] text-coral">Sync</p>
      </div>

      <nav className="mt-5 flex flex-col gap-0.5">
        {NAV_ITEMS.filter((item) => !item.adminOnly || role === "ADMIN").map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + "/");
          const isAlerts = item.href === "/alertas";
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between rounded-[7px] px-3 py-[11px] text-sm transition ${
                active ? "bg-coral font-semibold text-cream-50" : "font-medium text-cream-300 hover:bg-wine-dark"
              }`}
            >
              {item.label}
              {isAlerts && alertsCount > 0 && (
                <span className="rounded-full bg-cream-50 px-2 py-0.5 text-[11px] font-bold text-danger-text">
                  {alertsCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-wine-border pt-5">
        <p className="text-sm font-semibold text-cream-100">{userName}</p>
        <p className="mb-3 text-xs text-coral-light">{role === "ADMIN" ? "Administrador" : "Operador"}</p>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full rounded-md border border-wine-border px-2.5 py-[9px] text-left text-sm text-cream-300 transition hover:bg-wine-dark"
        >
          Sair
        </button>
      </div>
    </aside>
  );
}
