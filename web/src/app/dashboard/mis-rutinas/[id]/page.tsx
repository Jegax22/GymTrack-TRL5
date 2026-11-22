import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";

type Props = {
  params: Promise<{ id: string }>;
};

type Rutina = {
  id: string;
  title: string;
  objective: string;
  description: string;
  difficulty: string;
  estimated_minutes: number;
};

type Ejercicio = {
  id: string;
  name: string;
  sets: number;
  repetitions: number;
  rest_seconds: number;
  position: number;
  notes: string;
};

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );
}

async function ContenidoDetalle({ params }: Props) {
  await connection();

  const { id } = await params;

  if (!esUuid(id)) {
    notFound();
  }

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

  const { data: asignacion, error: asignacionError } =
    await supabase
      .from("client_workout_assignments")
      .select("workout_plan_id, assigned_at")
      .eq("client_id", userId)
      .eq("workout_plan_id", id)
      .maybeSingle();

  if (asignacionError) {
    console.error("GYMTRACK_CLIENT_ASSIGNMENT_DETAIL_ERROR", {
      code: asignacionError.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudo comprobar el acceso a esta rutina.
      </p>
    );
  }

  if (!asignacion) {
    notFound();
  }

  const { data: rutina, error: rutinaError } = await supabase
    .from("workout_plans")
    .select(
      "id, title, objective, description, difficulty, estimated_minutes"
    )
    .eq("id", id)
    .maybeSingle();

  if (rutinaError) {
    console.error("GYMTRACK_CLIENT_WORKOUT_DETAIL_ERROR", {
      code: rutinaError.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudo cargar la rutina.
      </p>
    );
  }

  if (!rutina) {
    notFound();
  }

  const { data: ejerciciosData, error: ejerciciosError } =
    await supabase
      .from("workout_exercises")
      .select(
        "id, name, sets, repetitions, rest_seconds, position, notes"
      )
      .eq("workout_plan_id", id)
      .order("position", { ascending: true });

  if (ejerciciosError) {
    console.error("GYMTRACK_CLIENT_EXERCISES_ERROR", {
      code: ejerciciosError.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudieron cargar los ejercicios de esta rutina.
      </p>
    );
  }

  const rutinaCliente = rutina as Rutina;
  const ejercicios = (ejerciciosData ?? []) as Ejercicio[];

  return (
    <>
      <header className="mb-8">
        <p className="ui-eyebrow">
          Mi rutina
        </p>

        <h1 className="ui-title mt-3">
          {rutinaCliente.title}
        </h1>

        <p className="mt-3 text-slate-400">
          {rutinaCliente.objective}
        </p>

        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <span className="rounded-full bg-cyan-950 px-4 py-2 text-cyan-300">
            {rutinaCliente.difficulty}
          </span>
          <span className="rounded-full bg-slate-800 px-4 py-2 text-slate-300">
            {rutinaCliente.estimated_minutes} minutos
          </span>
        </div>
      </header>

      {rutinaCliente.description && (
        <section className="ui-panel mb-8 p-6">
          <h2 className="text-xl font-semibold">Descripción</h2>
          <p className="mt-3 whitespace-pre-wrap break-words text-slate-300">
            {rutinaCliente.description}
          </p>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-bold">Ejercicios</h2>

        <div className="mt-6 grid gap-4">
          {ejercicios.map((ejercicio) => (
            <article
              key={ejercicio.id}
              className="ui-panel p-6 transition duration-200 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-raised)]"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-cyan-950 px-3 py-1 text-xs text-cyan-300">
                  Orden {ejercicio.position}
                </span>
                <h3 className="text-lg font-semibold">
                  {ejercicio.name}
                </h3>
              </div>

              <div className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                <p>
                  <span className="text-slate-400">Series: </span>
                  {ejercicio.sets}
                </p>
                <p>
                  <span className="text-slate-400">
                    Repeticiones: {""}
                  </span>
                  {ejercicio.repetitions}
                </p>
                <p>
                  <span className="text-slate-400">
                    Descanso: {""}
                  </span>
                  {ejercicio.rest_seconds} s
                </p>
              </div>

              {ejercicio.notes && (
                <p className="mt-4 whitespace-pre-wrap break-words text-sm text-slate-400">
                  {ejercicio.notes}
                </p>
              )}
            </article>
          ))}
        </div>

        {ejercicios.length === 0 && (
          <p className="ui-panel mt-6 p-6 text-sm text-slate-400">
            Esta rutina todavía no contiene ejercicios.
          </p>
        )}
      </section>
    </>
  );
}

export default function MisRutinaDetallePage(props: Props) {
  return (
    <DashboardShell role="client" activeHref="/dashboard/mis-rutinas">
      <Suspense
        fallback={
          <p className="text-slate-400">
            Cargando detalle de la rutina...
          </p>
        }
      >
        <ContenidoDetalle {...props} />
      </Suspense>
    </DashboardShell>
  );
}
