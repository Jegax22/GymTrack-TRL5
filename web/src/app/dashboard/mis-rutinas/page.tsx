import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

type Asignacion = {
  workout_plan_id: string;
  assigned_at: string;
};

type Rutina = {
  id: string;
  title: string;
  objective: string;
  description: string;
  difficulty: string;
  estimated_minutes: number;
};

async function ContenidoMisRutinas({ searchParams }: Props) {
  await connection();
  await searchParams;

  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();
  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  const { data: perfil, error: perfilError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (perfilError || perfil?.role !== "client") {
    redirect("/dashboard");
  }

  const { data: asignacionesData, error: asignacionesError } =
    await supabase
      .from("client_workout_assignments")
      .select("workout_plan_id, assigned_at")
      .eq("client_id", userId)
      .order("assigned_at", { ascending: false });

  if (asignacionesError) {
    console.error("GYMTRACK_CLIENT_WORKOUT_ASSIGNMENTS_ERROR", {
      code: asignacionesError.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudieron cargar tus asignaciones.
      </p>
    );
  }

  const asignaciones = (asignacionesData ?? []) as Asignacion[];
  const workoutPlanIds = asignaciones.map(
    (asignacion) => asignacion.workout_plan_id
  );

  let rutinas: Rutina[] = [];

  if (workoutPlanIds.length > 0) {
    const { data: rutinasData, error: rutinasError } =
      await supabase
        .from("workout_plans")
        .select(
          "id, title, objective, description, difficulty, estimated_minutes"
        )
        .in("id", workoutPlanIds);

    if (rutinasError) {
      console.error("GYMTRACK_CLIENT_WORKOUT_PLANS_ERROR", {
        code: rutinasError.code,
      });

      return (
        <p role="alert" className="text-red-300">
          No se pudieron cargar tus rutinas.
        </p>
      );
    }

    rutinas = (rutinasData ?? []) as Rutina[];
  }

  const asignacionesPorRutina = new Map(
    asignaciones.map((asignacion) => [
      asignacion.workout_plan_id,
      asignacion.assigned_at,
    ])
  );

  return (
    <>
      <header className="mb-10">
        <p className="ui-eyebrow">
          Panel de cliente
        </p>

        <h1 className="ui-title mt-3">Mis rutinas</h1>

        <p className="mt-3 text-slate-400">
          Consulta los planes de entrenamiento asignados por tu instructor.
        </p>
      </header>

      {rutinas.length === 0 ? (
        <section className="ui-panel p-6">
          <h2 className="text-xl font-semibold">
            No tienes rutinas asignadas
          </h2>
          <p className="mt-3 text-sm text-slate-400">
            Cuando un instructor te asigne una rutina, aparecerá en este
            espacio.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {rutinas.map((rutina) => (
            <article
              key={rutina.id}
              className="ui-panel p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-raised)]"
            >
              <span className="rounded-full bg-cyan-950 px-3 py-1 text-xs text-cyan-300">
                {rutina.difficulty}
              </span>

              <h2 className="mt-4 text-xl font-semibold">
                {rutina.title}
              </h2>

              <p className="mt-3 text-sm text-slate-300">
                {rutina.objective}
              </p>

              {rutina.description && (
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-400">
                  {rutina.description}
                </p>
              )}

              <div className="mt-5 space-y-2 border-t border-slate-800 pt-4 text-sm text-slate-400">
                <p>
                  Duración estimada:{" "}
                  <span className="font-medium text-white">
                    {rutina.estimated_minutes} minutos
                  </span>
                </p>

                <p>
                  Asignada el:{" "}
                  <span className="font-medium text-white">
                    {new Intl.DateTimeFormat("es-CO", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      timeZone: "UTC",
                    }).format(
                      new Date(asignacionesPorRutina.get(rutina.id) ?? "")
                    )}
                  </span>
                </p>
              </div>

              <Link
                href={`/dashboard/mis-rutinas/${rutina.id}`}
                className="ui-primary mt-5 inline-flex px-4 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Ver rutina y ejercicios
              </Link>
            </article>
          ))}
        </section>
      )}
    </>
  );
}

export default function MisRutinasPage(props: Props) {
  return (
    <DashboardShell role="client" activeHref="/dashboard/mis-rutinas">
      <Suspense
        fallback={
          <p className="text-slate-400">Cargando mis rutinas...</p>
        }
      >
        <ContenidoMisRutinas {...props} />
      </Suspense>
    </DashboardShell>
  );
}
