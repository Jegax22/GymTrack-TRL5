
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { asignarInstructor } from "@/app/actions/asignaciones";
import { DashboardShell } from "@/components/dashboard-shell";

type Perfil = {
  id: string;
  full_name: string | null;
  role: string;
};

type Asignacion = {
  id: string;
  client_id: string;
  instructor_id: string;
  created_at: string;
};

type Props = {
  searchParams: Promise<{ estado?: string }>;
};

async function ContenidoAsignaciones({
  searchParams,
}: Props) {
  await connection();

  const { estado } = await searchParams;
  const supabase = await createClient();

  // Verificar la identidad.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // Verificar el rol en PostgreSQL.
  const { data: perfilActual, error: roleError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (roleError || perfilActual?.role !== "admin") {
    redirect("/dashboard");
  }

  // Consultar perfiles y relaciones.
  const [perfilesResult, asignacionesResult] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role")
        .order("full_name"),

      supabase
        .from("client_instructor_assignments")
        .select("id, client_id, instructor_id, created_at")
        .order("created_at", { ascending: false }),
    ]);

  if (perfilesResult.error || asignacionesResult.error) {
    console.error("GYMTRACK_ASSIGNMENTS_READ_ERROR", {
      perfiles: perfilesResult.error?.code,
      asignaciones: asignacionesResult.error?.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudieron cargar los datos.
        Revisa los permisos de Supabase.
      </p>
    );
  }

  const perfiles = (perfilesResult.data ?? []) as Perfil[];

  const asignaciones =
    (asignacionesResult.data ?? []) as Asignacion[];

  const nombres = new Map(
    perfiles.map((p) => [p.id, p.full_name || "Sin nombre"])
  );

  const clientesAsignados = new Set(
    asignaciones.map((a) => a.client_id)
  );

  const clientesDisponibles = perfiles.filter(
    (p) =>
      p.role === "client" &&
      !clientesAsignados.has(p.id)
  );

  const instructores = perfiles.filter(
    (p) => p.role === "instructor"
  );

  const mensajes: Record<string, string> = {
    correcto: "Asignación registrada correctamente.",
    duplicado: "El cliente ya tiene un instructor asignado.",
    "datos-invalidos": "Selecciona un cliente y un instructor válidos.",
    error: "No fue posible guardar la asignación.",
  };

  return (
    <>
      <div className="mb-8">
        <p className="ui-eyebrow">
          Administración del gimnasio
        </p>

        <h1 className="ui-title mt-3">
          Asignación de instructores
        </h1>

        <p className="mt-3 text-slate-400">
          Vincula a cada cliente con un instructor
          responsable de su entrenamiento.
        </p>
      </div>

      {estado && mensajes[estado] && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-cyan-900 bg-cyan-950/30 p-4 text-sm text-cyan-200"
        >
          {mensajes[estado]}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="ui-panel p-6">
          <h2 className="text-xl font-semibold">
            Nueva asignación
          </h2>

          <form
            action={asignarInstructor}
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="client_id"
                className="mb-2 block text-sm"
              >
                Seleccionar cliente
              </label>

              <select
                id="client_id"
                name="client_id"
                required
                defaultValue=""
                className="ui-field"
              >
                <option value="" disabled>
                  Selecciona un cliente
                </option>

                {clientesDisponibles.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.full_name || "Sin nombre"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="instructor_id"
                className="mb-2 block text-sm"
              >
                Seleccionar instructor
              </label>

              <select
                id="instructor_id"
                name="instructor_id"
                required
                defaultValue=""
                className="ui-field"
              >
                <option value="" disabled>
                  Selecciona un instructor
                </option>

                {instructores.map((instructor) => (
                  <option
                    key={instructor.id}
                    value={instructor.id}
                  >
                    {instructor.full_name || "Sin nombre"}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={
                clientesDisponibles.length === 0 ||
                instructores.length === 0
              }
              className="ui-primary w-full px-5 py-3 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Asignar instructor
            </button>
          </form>

          {clientesDisponibles.length === 0 && (
            <p className="mt-4 text-sm text-slate-400">
              No hay clientes disponibles para asignar.
            </p>
          )}

          {instructores.length === 0 && (
            <p className="mt-4 text-sm text-slate-400">
              No hay cuentas con rol instructor.
            </p>
          )}
        </div>

        <div className="ui-panel p-6">
          <h2 className="text-xl font-semibold">
            Resumen
          </h2>

          <div className="mt-6 space-y-4">
            <p className="text-slate-300">
              Instructores disponibles:
              <strong className="ml-2 text-white">
                {instructores.length}
              </strong>
            </p>

            <p className="text-slate-300">
              Clientes sin asignar:
              <strong className="ml-2 text-white">
                {clientesDisponibles.length}
              </strong>
            </p>

            <p className="text-slate-300">
              Asignaciones registradas:
              <strong className="ml-2 text-white">
                {asignaciones.length}
              </strong>
            </p>
          </div>
        </div>
      </section>

      <section className="ui-panel mt-8 overflow-hidden">
        <div className="border-b border-[var(--border)] p-6">
          <h2 className="text-xl font-semibold">
            Clientes asignados
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="ui-table w-full min-w-[550px] text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="p-4">
                  Cliente
                </th>
                <th scope="col" className="p-4">
                  Instructor
                </th>
              </tr>
            </thead>

            <tbody>
              {asignaciones.map((a) => (
                <tr key={a.id}>
                  <td className="p-4">
                    {nombres.get(a.client_id) ?? "Sin nombre"}
                  </td>
                  <td className="p-4">
                    {nombres.get(a.instructor_id) ?? "Sin nombre"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {asignaciones.length === 0 && (
          <p className="p-6 text-sm text-slate-400">
            Todavía no hay asignaciones registradas.
          </p>
        )}
      </section>
    </>
  );
}

export default function AsignacionesPage(props: Props) {
  return (
    <DashboardShell role="admin" activeHref="/dashboard/asignaciones">
      <Suspense
        fallback={
          <p className="text-slate-400">Cargando asignaciones...</p>
        }
      >
        <ContenidoAsignaciones {...props} />
      </Suspense>
    </DashboardShell>
  );
}
