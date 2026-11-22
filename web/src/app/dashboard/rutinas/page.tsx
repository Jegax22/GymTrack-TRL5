
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { crearRutina } from "@/app/actions/rutinas";

type Rutina = {
  id: string;
  title: string;
  objective: string;
  description: string;
  difficulty: string;
  estimated_minutes: number;
  created_at: string;
};

type Props = {
  searchParams: Promise<{ estado?: string }>;
};

async function ContenidoRutinas({
  searchParams,
}: Props) {
  await connection();

  const { estado } = await searchParams;
  const supabase = await createClient();

  // 1. Comprobar autenticacion.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // 2. Comprobar rol de instructor.
  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", userId)
      .single();

  if (profileError || profile?.role !== "instructor") {
    redirect("/dashboard");
  }

  // 3. Consultar exclusivamente las rutinas propias.
  const { data, error } = await supabase
    .from("workout_plans")
    .select(
      "id, title, objective, description, difficulty, estimated_minutes, created_at"
    )
    .eq("instructor_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("GYMTRACK_WORKOUT_READ_ERROR", {
      code: error.code,
    });

    return (
      <div className="rounded-xl border border-red-900 bg-red-950/30 p-6">
        <p className="text-red-200">
          No se pudieron cargar las rutinas.
          Revisa la configuración de Supabase.
        </p>
      </div>
    );
  }

  const rutinas = (data ?? []) as Rutina[];

  const mensajes: Record<string, string> = {
    correcto: "La rutina se creó correctamente.",
    "datos-invalidos":
      "Revisa los campos de la rutina e inténtalo nuevamente.",
    error:
      "No fue posible guardar la rutina. Revisa la terminal.",
  };

  return (
    <>
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Panel de instructor
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Gestión de rutinas
        </h1>

        <p className="mt-3 text-slate-400">
          Crea y organiza planes de entrenamiento
          para los clientes del gimnasio.
        </p>
      </header>

      {estado && mensajes[estado] && (
        <div
          role="status"
          className="mb-6 rounded-lg border border-cyan-900 bg-cyan-950/30 p-4 text-sm text-cyan-200"
        >
          {mensajes[estado]}
        </div>
      )}

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Crear nueva rutina
          </h2>

          <form action={crearRutina} className="mt-6 space-y-5">
            <div>
              <label htmlFor="title" className="mb-2 block text-sm">
                Nombre de la rutina
              </label>

              <input
                id="title"
                name="title"
                type="text"
                required
                minLength={3}
                maxLength={100}
                placeholder="Ej. Entrenamiento general A"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label htmlFor="objective" className="mb-2 block text-sm">
                Objetivo
              </label>

              <input
                id="objective"
                name="objective"
                type="text"
                required
                minLength={3}
                maxLength={120}
                placeholder="Ej. Acondicionamiento físico general"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label htmlFor="description" className="mb-2 block text-sm">
                Descripción
              </label>

              <textarea
                id="description"
                name="description"
                rows={4}
                maxLength={1000}
                placeholder="Descripción general de la rutina"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label htmlFor="difficulty" className="mb-2 block text-sm">
                Nivel de dificultad
              </label>

              <select
                id="difficulty"
                name="difficulty"
                required
                defaultValue=""
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
              >
                <option value="" disabled>
                  Selecciona una dificultad
                </option>
                <option value="principiante">Principiante</option>
                <option value="intermedio">Intermedio</option>
                <option value="avanzado">Avanzado</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="estimated_minutes"
                className="mb-2 block text-sm"
              >
                Duración estimada (minutos)
              </label>

              <input
                id="estimated_minutes"
                name="estimated_minutes"
                type="number"
                required
                min={10}
                max={180}
                step={1}
                placeholder="Ej. 45"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Guardar rutina
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Resumen del instructor
          </h2>

          <p className="mt-5 text-sm text-slate-400">
            Rutinas creadas
          </p>

          <p className="mt-2 text-5xl font-bold text-cyan-400">
            {rutinas.length}
          </p>

          <p className="mt-6 text-sm text-slate-400">
            Las rutinas que crees aparecerán en
            el listado inferior.
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">
          Mis rutinas
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {rutinas.map((rutina) => (
            <article
              key={rutina.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6"
            >
              <span className="rounded-full bg-cyan-950 px-3 py-1 text-xs text-cyan-300">
                {rutina.difficulty}
              </span>

              <h3 className="mt-4 text-xl font-semibold">
                {rutina.title}
              </h3>

              <p className="mt-3 text-sm text-slate-300">
                {rutina.objective}
              </p>

              {rutina.description && (
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-400">
                  {rutina.description}
                </p>
              )}

              <div className="mt-5 border-t border-slate-800 pt-4 text-sm text-slate-400">
                Duración estimada:{" "}
                <span className="font-medium text-white">
                  {rutina.estimated_minutes} minutos
                </span>
              </div>

<Link
  href={`/dashboard/rutinas/${rutina.id}`}
  className="mt-5 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
>
  Ver y agregar ejercicios
</Link>

            </article>
          ))}
        </div>

        {rutinas.length === 0 && (
          <p className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
            Todavía no has creado ninguna rutina.
          </p>
        )}
      </section>
    </>
  );
}

export default function RutinasPage(props: Props) {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-6">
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
              Cargando rutinas...
            </p>
          }
        >
          <ContenidoRutinas {...props} />
        </Suspense>
      </div>
    </main>
  );
}
