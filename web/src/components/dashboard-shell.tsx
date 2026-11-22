import Link from "next/link";

import { cerrarSesion } from "@/app/actions/logout";

type Rol = "admin" | "instructor" | "client";

type NavItem = {
  label: string;
  href: string;
};

const navigation: Record<Rol, NavItem[]> = {
  admin: [
    { label: "Resumen", href: "/dashboard" },
    { label: "Usuarios", href: "/dashboard/usuarios" },
    { label: "Asignaciones", href: "/dashboard/asignaciones" },
  ],
  instructor: [
    { label: "Resumen", href: "/dashboard" },
    { label: "Mis rutinas", href: "/dashboard/rutinas" },
    { label: "Asignar rutinas", href: "/dashboard/asignar-rutinas" },
  ],
  client: [
    { label: "Resumen", href: "/dashboard" },
    { label: "Mis rutinas", href: "/dashboard/mis-rutinas" },
  ],
};

const roleLabels: Record<Rol, string> = {
  admin: "Administrador",
  instructor: "Instructor",
  client: "Cliente",
};

export function DashboardShell({
  children,
  role,
  activeHref,
}: {
  children: React.ReactNode;
  role: Rol;
  activeHref?: string;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] px-5 py-6 lg:flex lg:flex-col">
          <Link href="/dashboard" className="flex items-center gap-3 px-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-black text-[var(--accent-ink)]">
              G
            </span>
            <span className="text-lg font-bold tracking-tight">GymTrack</span>
          </Link>

          <div className="mt-10 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Espacio de trabajo
          </div>

          <nav aria-label="Navegación principal" className="mt-3 space-y-1">
            {navigation[role].map((item) => {
              const isActive = activeHref === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isActive
                      ? "bg-[var(--accent)]/10 text-[var(--accent)]"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-xl border border-[var(--border)] bg-slate-950/40 p-4">
            <p className="text-xs font-medium text-slate-500">Sesión activa</p>
            <p className="mt-1 text-sm font-semibold text-slate-200">
              {roleLabels[role]}
            </p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-xl">
            <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
              <Link
                href="/dashboard"
                className="flex items-center gap-2.5 lg:hidden"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-black text-[var(--accent-ink)]">
                  G
                </span>
                <span className="font-bold tracking-tight">GymTrack</span>
              </Link>

              <div className="hidden text-sm text-slate-400 lg:block">
                {roleLabels[role]} · Espacio de trabajo
              </div>

              <form action={cerrarSesion}>
                <button
                  type="submit"
                  className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold text-slate-300 transition-colors duration-200 hover:border-red-400/40 hover:bg-red-400/10 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  Cerrar sesión
                </button>
              </form>
            </div>

            <nav
              aria-label="Navegación móvil"
              className="flex gap-1 overflow-x-auto border-t border-[var(--border)] px-4 py-2 lg:hidden"
            >
              {navigation[role].map((item) => {
                const isActive = activeHref === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--accent)]/10 text-[var(--accent)]"
                        : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </header>

          <main className="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
