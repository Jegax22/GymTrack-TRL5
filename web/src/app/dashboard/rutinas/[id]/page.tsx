
import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { agregarEjercicio } from "@/app/actions/ejercicios";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string }>;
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

async function DetalleRutina({
  params,
  searchParams,
}: Props) {
  await connection();

  const { id } = await params;
  const { estado } = await searchParams;

  if (!esUuid(id)) {
    notFound();
  }

  const supabase = await createClient();

  // Comprobar sesion.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // Comprobar rol.
  const { data: perfil, error: profileError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (profileError || perfil?.role !== "instructor") {
    redirect("/dashboard");
  }

  // Obtener solo una rutina propia.
  const { data: rutina, error: rutinaError } =
    await supabase
      .from("workout_plans")
      .select(
        "id, title, objective, difficulty, estimated_minutes"
      )
      .eq("id", id)
      .eq("instructor_id", userId)
      .maybeSingle();

  if (rutinaError) {
    return (
      <p role="alert" className="text-red-300">
        No se pudo consultar la rutina.
      </p>
    );
  }


if (!rutina) {
  notFound();
}


  // Consultar ejercicios de esta rutina.
  const { data, error } = await supabase
    .from("workout_exercises")
    .select(
      "id, name, sets, repetitions, rest_seconds, position, notes"
    )
    .eq("workout_plan_id", id)
    .order("position", { ascending: true });

  if (error) {
    console.error("GYMTRACK_EXERCISES_READ_ERROR", {
      code: error.code,
    });

    return (
      <p role="alert" className="text-red-300">
        No se pudieron cargar los ejercicios.
      </p>
    );
  }

  const ejercicios = (data ?? []) as Ejercicio[];

  // Proponer la primera posicion disponible.
  const posicionesUsadas = new Set(
    ejercicios.map((ejercicio) => ejercicio.position)
  );

  let siguientePosicion = 1;

  while (
    siguientePosicion <= 100 &&
    posicionesUsadas.has(siguientePosicion)
  ) {
    siguientePosicion++;
  }

  const mensajes: Record<string, string> = {
    correcto: "Ejercicio agregado correctamente.",
    "datos-invalidos":
      "Revisa los valores del formulario.",
    "posicion-ocupada":
      "Esa posicion ya esta ocupada en la rutina.",
    error:
      "No fue posible guardar el ejercicio.",
  };

  return (
    <>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Gestión de rutinas
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          {rutina.title}
        </h1>

        <p className="mt-3 text-slate-400">
          {rutina.objective}
        </p>

        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <span className="rounded-full bg-cyan-950 px-4 py-2 text-cyan-300">
            {rutina.difficulty}
          </span>

          <span className="rounded-full bg-slate-800 px-4 py-2 text-slate-300">
            {rutina.estimated_minutes} minutos
          </span>
        </div>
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
            Agregar ejercicio
          </h2>

          <form
            action={agregarEjercicio}
            className="mt-6 space-y-5"
          >
            <input
              type="hidden"
              name="workout_plan_id"
              value={rutina.id}
            />

            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm"
              >
                Nombre del ejercicio
              </label>

              <input
                id="name"
                name="name"
                type="text"
                required
                minLength={3}
                maxLength={120}
                placeholder="Ej. Sentadilla sin carga"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="sets"
                  className="mb-2 block text-sm"
                >
                  Series
                </label>
                <input
                  id="sets"
                  name="sets"
                  type="number"
                  required
                  min={1}
                  max={10}
                  step={1}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                />
              </div>

              <div>
                <label
                  htmlFor="repetitions"
                  className="mb-2 block text-sm"
                >
                  Repeticiones
                </label>
                <input
                  id="repetitions"
                  name="repetitions"
                  type="number"
                  required
                  min={1}
                  max={100}
                  step={1}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="rest_seconds"
                  className="mb-2 block text-sm"
                >
                  Descanso (segundos)
                </label>
                <input
                  id="rest_seconds"
                  name="rest_seconds"
                  type="number"
                  required
                  min={0}
                  max={600}
                  step={1}
                  defaultValue={60}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                />
              </div>

              <div>
                <label
                  htmlFor="position"
                  className="mb-2 block text-sm"
                >
                  Orden
                </label>
                <input
                  id="position"
                  name="position"
                  type="number"
                  required
                  min={1}
                  max={100}
                  step={1}
                  defaultValue={
                    siguientePosicion <= 100
                      ? siguientePosicion
                      : undefined
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="notes"
                className="mb-2 block text-sm"
              >
                Observaciones
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                maxLength={500}
                placeholder="Indicaciones generales del instructor"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400"
              />
            </div>

            <button
              type="submit"
              disabled={siguientePosicion > 100}
              className="w-full rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Guardar ejercicio
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Resumen de la rutina
          </h2>

          <p className="mt-5 text-sm text-slate-400">
            Ejercicios registrados
          </p>

          <p className="mt-2 text-5xl font-bold text-cyan-400">
            {ejercicios.length}
          </p>

          <p className="mt-6 text-sm text-slate-400">
            Los ejercicios se muestran según
            su orden de ejecución.
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">
          Ejercicios de la rutina
        </h2>

        <div className="mt-6 grid gap-4">
          {ejercicios.map((ejercicio) => (
            <article
              key={ejercicio.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6"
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
                  <span className="text-slate-400">
                    Series:{" "}
                  </span>
                  {ejercicio.sets}
                </p>

                <p>
                  <span className="text-slate-400">
                    Repeticiones:{" "}
                  </span>
                  {ejercicio.repetitions}
                </p>

                <p>
                  <span className="text-slate-400">
                    Descanso:{" "}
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
          <p className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
            Esta rutina todavía no contiene ejercicios.
          </p>
        )}
      </section>
    </>
  );
}

export default function RutinaDetallePage(props: Props) {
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
            href="/dashboard/rutinas"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
          >
            Volver a mis rutinas
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <Suspense
          fallback={
            <p className="text-slate-400">
              Cargando detalles de la rutina...
            </p>
          }
        >
          <DetalleRutina {...props} />
        </Suspense>
      </div>
    </main>
  );
}
