
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { asignarRutina } from "@/app/actions/asignar-rutina";

type Props = {
  searchParams: Promise<{ estado?: string }>;
};

type Rutina = {
  id: string;
  title: string;
};

type Vinculacion = {
  client_id: string;
};

type Cliente = {
  id: string;
  full_name: string | null;
};

type Asignacion = {
  id: string;
  client_id: string;
  workout_plan_id: string;
  assigned_at: string;
};

async function ContenidoAsignaciones({
  searchParams,
}: Props) {
  await connection();

  const { estado } = await searchParams;
  const supabase = await createClient();

  // 1. Verificar sesion.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // 2. Comprobar el rol real.
  const { data: perfil, error: perfilError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (perfilError || perfil?.role !== "instructor") {
    redirect("/dashboard");
  }

  // 3. Consultar rutinas propias, vinculaciones
  // y asignaciones registradas.
  const [
    rutinasResultado,
    vinculacionesResultado,
    asignacionesResultado,
  ] = await Promise.all([
    supabase
      .from("workout_plans")
      .select("id, title")
      .eq("instructor_id", userId)
      .order("title"),

    supabase
      .from("client_instructor_assignments")
      .select("client_id")
      .eq("instructor_id", userId),

    supabase
      .from("client_workout_assignments")
      .select(
        "id, client_id, workout_plan_id, assigned_at"
      )
      .eq("assigned_by", userId)
      .order("assigned_at", { ascending: false }),
  ]);

  if (
    rutinasResultado.error ||
    vinculacionesResultado.error ||
    asignacionesResultado.error
  ) {
    console.error("GYMTRACK_ASSIGN_PAGE_ERROR", {
      rutinas: rutinasResultado.error?.code,
      vinculaciones: vinculacionesResultado.error?.code,
      asignaciones: asignacionesResultado.error?.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudieron cargar los datos de asignación.
        Revisa las políticas RLS y la terminal.
      </p>
    );
  }

  const rutinas = (rutinasResultado.data ?? []) as Rutina[];

  const vinculaciones =
    (vinculacionesResultado.data ?? []) as Vinculacion[];

  const asignaciones =
    (asignacionesResultado.data ?? []) as Asignacion[];

  // 4. Obtener los identificadores de clientes
  // que pertenecen a este instructor.
  const clientIds = vinculaciones.map(
    (vinculacion) => vinculacion.client_id
  );

  let clientes: Cliente[] = [];

  if (clientIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "client")
      .in("id", clientIds)
      .order("full_name");

    if (error) {
      console.error("GYMTRACK_CLIENT_NAMES_ERROR", {
        code: error.code,
      });

      return (
        <p role="alert" className="text-red-300">
          No se pudieron consultar los clientes.
        </p>
      );
    }

    clientes = (data ?? []) as Cliente[];
  }

  // 5. Crear mapas para mostrar nombres.
  const nombresClientes = new Map(
    clientes.map((cliente) => [
      cliente.id,
      cliente.full_name || "Cliente sin nombre",
    ])
  );

  const nombresRutinas = new Map(
    rutinas.map((rutina) => [rutina.id, rutina.title])
  );

  // Mostrar solo asignaciones asociadas
  // a los clientes y rutinas actualmente visibles.
  const asignacionesVisibles = asignaciones.filter(
    (asignacion) =>
      nombresClientes.has(asignacion.client_id) &&
      nombresRutinas.has(asignacion.workout_plan_id)
  );

  const mensajes: Record<string, string> = {
    correcto: "Rutina asignada correctamente.",
    duplicado:
      "Este cliente ya tiene asignada esa rutina.",
    "datos-invalidos":
      "Selecciona una rutina y un cliente válidos.",
    "rutina-no-autorizada":
      "No tienes autorización para asignar esa rutina.",
    "cliente-no-autorizado":
      "Ese cliente no está vinculado a tu cuenta.",
    error:
      "No fue posible completar la asignación.",
  };

  return (
    <>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Panel de instructor
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Asignar rutinas a clientes
        </h1>

        <p className="mt-3 text-slate-400">
          Vincula tus planes de entrenamiento con
          los clientes bajo tu responsabilidad.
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
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Nueva asignación
          </h2>

          <form
            action={asignarRutina}
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="workout_plan_id"
                className="mb-2 block text-sm"
              >
                Seleccionar rutina
              </label>

              <select
                id="workout_plan_id"
                name="workout_plan_id"
                required
                defaultValue=""
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
              >
                <option value="" disabled>
                  Selecciona una rutina
                </option>

                {rutinas.map((rutina) => (
                  <option
                    key={rutina.id}
                    value={rutina.id}
                  >
                    {rutina.title}
                  </option>
                ))}
              </select>
            </div>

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
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
              >
                <option value="" disabled>
                  Selecciona un cliente
                </option>

                {clientes.map((cliente) => (
                  <option
                    key={cliente.id}
                    value={cliente.id}
                  >
                    {cliente.full_name ||
                      "Cliente sin nombre"}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={
                rutinas.length === 0 ||
                clientes.length === 0
              }
              className="w-full rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Asignar rutina
            </button>
          </form>

          {rutinas.length === 0 && (
            <p className="mt-4 text-sm text-slate-400">
              Primero debes crear una rutina.
            </p>
          )}

          {clientes.length === 0 && (
            <p className="mt-4 text-sm text-slate-400">
              No tienes clientes vinculados disponibles.
              Comprueba la asignación administrativa.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Resumen
          </h2>

          <div className="mt-6 space-y-4 text-slate-300">
            <p>
              Rutinas creadas:{" "}
              <strong className="text-white">
                {rutinas.length}
              </strong>
            </p>

            <p>
              Clientes vinculados:{" "}
              <strong className="text-white">
                {clientes.length}
              </strong>
            </p>

            <p>
              Asignaciones actuales visibles:{" "}
              <strong className="text-white">
                {asignacionesVisibles.length}
              </strong>
            </p>
          </div>
        </div>
      </section>

      <section className="mt-8 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="border-b border-slate-800 p-6">
          <h2 className="text-xl font-semibold">
            Asignaciones realizadas
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[550px] text-left text-sm">
            <thead className="bg-slate-800/60 text-slate-300">
              <tr>
                <th scope="col" className="p-4">
                  Cliente
                </th>
                <th scope="col" className="p-4">
                  Rutina
                </th>
                <th scope="col" className="p-4">
                  Fecha
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {asignacionesVisibles.map((asignacion) => (
                <tr key={asignacion.id}>
                  <td className="p-4">
                    {nombresClientes.get(
                      asignacion.client_id
                    )}
                  </td>

                  <td className="p-4">
                    {nombresRutinas.get(
                      asignacion.workout_plan_id
                    )}
                  </td>

                  <td className="p-4 text-slate-400">
                    {new Intl.DateTimeFormat("es-CO", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      timeZone: "UTC",
                    }).format(
                      new Date(asignacion.assigned_at)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {asignacionesVisibles.length === 0 && (
          <p className="p-6 text-sm text-slate-400">
            Todavía no hay asignaciones para mostrar.
          </p>
        )}
      </section>
    </>
  );
}

export default function AsignarRutinasPage(props: Props) {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 p-6">
          <Link
            href="/dashboard"
            className="text-xl font-bold text-cyan-400"
          >
            GYMTRACK
          </Link>

          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
          >
            Volver al panel
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <Suspense
          fallback={
            <p className="text-slate-400">
              Cargando rutinas y clientes...
            </p>
          }
        >
          <ContenidoAsignaciones {...props} />
        </Suspense>
      </div>
    </main>
  );
}
