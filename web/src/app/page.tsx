import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Este componente consulta Supabase durante la solicitud.
async function EstadoSupabase() {
  await connection();

  const supabase = await createClient();

  const { error } = await supabase
    .from("profiles")
    .select("id", {
      count: "exact",
      head: true,
    });

  // Mensaje de diagnostico visible solamente en
  // la terminal del servidor.
if (error) {
  console.log(
    "GYMTRACK_SUPABASE_DIAGNOSTIC",
    JSON.stringify({
      type: error.constructor?.name,
      code: error.code ?? null,
      message: error.message ?? null,
      details: error.details ?? null,
      hint: error.hint ?? null,
      properties: Object.getOwnPropertyNames(error),
    }, null, 2)
  );
}

  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <span
        className={`rounded-full px-4 py-2 text-sm font-semibold ${
          error
            ? "bg-red-500/15 text-red-400"
            : "bg-emerald-500/15 text-emerald-400"
        }`}
      >
        {error
          ? "Supabase: error de consulta"
          : "Supabase: consulta correcta"}
      </span>

      <span className="rounded-full bg-cyan-500/15 px-4 py-2 text-sm font-semibold text-cyan-400">
        Next.js: operativo
      </span>

      {error && (
        <p className="w-full text-sm text-red-300">
          Se ha detectado un problema con Supabase.
          Revisa el diagnóstico en la terminal de VS Code.
        </p>
      )}
    </div>
  );
}

export default function Home() {
  const roles = [
    {
      title: "Administrador",
      description: "Gestión de usuarios y supervisión.",
    },
    {
      title: "Instructor",
      description: "Creación y asignación de rutinas.",
    },
    {
      title: "Cliente",
      description: "Consulta de rutinas y progreso.",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <header className="border-b border-slate-800 pb-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
            GymTrack
          </p>

          <h1 className="mt-4 text-4xl font-bold">
            Gestión inteligente para gimnasios
          </h1>

          <p className="mt-3 max-w-2xl text-slate-400">
            Plataforma web para administrar usuarios,
            asignar rutinas y realizar seguimiento
            del progreso de los clientes.
          </p>
        </header>

        <nav
          aria-label="Acceso de usuarios"
          className="mt-8 flex flex-wrap gap-4"
        >
          <Link
            href="/login"
            className="rounded-lg bg-cyan-500 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Iniciar sesión
          </Link>

          <Link
            href="/registro"
            className="rounded-lg border border-slate-700 px-6 py-3 font-semibold hover:bg-slate-800"
          >
            Crear cuenta
          </Link>
        </nav>

        <section className="mt-10 grid gap-6 md:grid-cols-3">
          {roles.map((role) => (
            <article
              key={role.title}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6"
            >
              <h2 className="text-xl font-semibold">
                {role.title}
              </h2>

              <p className="mt-3 text-sm text-slate-400">
                {role.description}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-10 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold">
            Estado de los servicios
          </h2>

          <Suspense
            fallback={
              <p className="mt-5 text-sm text-slate-400">
                Verificando Supabase...
              </p>
            }
          >
            <EstadoSupabase />
          </Suspense>
        </section>

        <footer className="mt-12 border-t border-slate-800 pt-6 text-sm text-slate-500">
          GymTrack TRL5 — Proyecto académico de
          Ingeniería de Sistemas, UNAD.
        </footer>
      </div>
    </main>
  );
}
