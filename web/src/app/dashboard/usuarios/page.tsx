import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";

type Perfil = {
  id: string;
  full_name: string | null;
  role: string;
  created_at: string;
};

const nombresRol: Record<string, string> = {
  admin: "Administrador",
  instructor: "Instructor",
  client: "Cliente",
};

async function ListadoUsuarios() {
  // Evitar consultas privadas durante prerenderizado.
  await connection();

  const supabase = await createClient();

  // 1. Verificar autenticacion.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // 2. Consultar el rol desde PostgreSQL.
  const { data: perfilActual, error: roleError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (roleError || !perfilActual) {
    return (
      <p className="text-red-300">
        No se pudo verificar tu perfil.
      </p>
    );
  }

  // 3. Solo administradores pueden usar esta pagina.
  if (perfilActual.role !== "admin") {
    redirect("/dashboard");
  }

  // 4. Consultar perfiles.
  // PostgreSQL aplica tambien la politica RLS.
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("GYMTRACK_USERS_LIST_ERROR", {
      code: error.code,
      message: error.message,
    });

    return (
      <div className="rounded-xl border border-red-900 bg-red-950/30 p-6">
        <h2 className="text-xl font-bold">
          No se pudo cargar el listado
        </h2>

        <p className="mt-3 text-sm text-slate-300">
          Comprueba las políticas de lectura
          administrativa en Supabase.
        </p>
      </div>
    );
  }

  const usuarios = (data ?? []) as Perfil[];

  const totalAdmins = usuarios.filter(
    (u) => u.role === "admin"
  ).length;

  const totalInstructores = usuarios.filter(
    (u) => u.role === "instructor"
  ).length;

  const totalClientes = usuarios.filter(
    (u) => u.role === "client"
  ).length;

  const indicadores = [
    { titulo: "Usuarios", cantidad: usuarios.length },
    { titulo: "Administradores", cantidad: totalAdmins },
    { titulo: "Instructores", cantidad: totalInstructores },
    { titulo: "Clientes", cantidad: totalClientes },
  ];

  return (
    <>
      <div className="mb-8">
        <p className="ui-eyebrow">
          Administración
        </p>

        <h1 className="ui-title mt-3">
          Gestión de usuarios
        </h1>

        <p className="mt-3 text-slate-400">
          Consulta de los perfiles registrados
          en el sistema GymTrack.
        </p>
      </div>

      <section
        aria-label="Resumen de usuarios"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {indicadores.map((indicador) => (
          <article
            key={indicador.titulo}
            className="ui-panel p-5"
          >
            <p className="text-sm text-slate-400">
              {indicador.titulo}
            </p>

            <p className="mt-2 text-3xl font-bold text-white">
              {indicador.cantidad}
            </p>
          </article>
        ))}
      </section>

      <section className="ui-panel mt-8 overflow-hidden">
        <div className="border-b border-[var(--border)] p-6">
          <h2 className="text-xl font-semibold">
            Usuarios registrados
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Listado de perfiles con acceso autorizado
            para administradores.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="ui-table w-full min-w-[650px] text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="px-6 py-4">
                  Nombre
                </th>
                <th scope="col" className="px-6 py-4">
                  Rol
                </th>
                <th scope="col" className="px-6 py-4">
                  Fecha de registro
                </th>
              </tr>
            </thead>

            <tbody>
              {usuarios.map((usuario) => (
                <tr
                  key={usuario.id}
                  className="transition-colors"
                >
                  <td className="px-6 py-4 font-medium">
                    {usuario.full_name || "Sin nombre"}
                  </td>

                  <td className="px-6 py-4">
                    <span className="rounded-full bg-cyan-950 px-3 py-1 text-xs text-cyan-300">
                      {nombresRol[usuario.role] ??
                        "Desconocido"}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-slate-400">
                    {new Intl.DateTimeFormat("es-CO", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      timeZone: "UTC",
                    }).format(new Date(usuario.created_at))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {usuarios.length === 0 && (
          <p className="p-6 text-sm text-slate-400">
            No hay perfiles para mostrar.
          </p>
        )}
      </section>
    </>
  );
}

export default function UsuariosPage() {
  return (
    <DashboardShell role="admin" activeHref="/dashboard/usuarios">
      <Suspense
        fallback={
          <p className="text-slate-400">
            Verificando permisos y cargando usuarios...
          </p>
        }
      >
        <ListadoUsuarios />
      </Suspense>
    </DashboardShell>
  );
}
