import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";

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
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Panel de cliente
        </p>

        <h1 className="mt-3 text-3xl font-bold">Mis rutinas</h1>

        <p className="mt-3 text-slate-400">
          Consulta los planes de entrenamiento asignados por tu instructor.
        </p>
      </header>

      {rutinas.length === 0 ? (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            No tienes rutinas asignadas
          </h2>
          <p className="mt-3 text-sm text-slate-400">
            Cuando un instructor te asigne una rutina, aparecerá en este
            espacio.
          </p>
        </section>
      ) : (
        <section className="grid gap-5 md:grid-cols-2">
          {rutinas.map((rutina) => (
            <article
              key={rutina.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6"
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
                className="mt-5 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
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
            <p className="text-slate-400">Cargando mis rutinas...</p>
          }
        >
          <ContenidoMisRutinas {...props} />
        </Suspense>
      </div>
    </main>
  );
}
