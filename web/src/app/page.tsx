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
    <main className="min-h-screen bg-[var(--background)] text-white">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-10 sm:px-10 sm:py-14">
          <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            GymTrack
          </p>

        <h1 className="relative mt-4 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Gestión inteligente para gimnasios
          </h1>

          <p className="relative mt-5 max-w-2xl text-base leading-7 text-slate-400">
            Plataforma web para administrar usuarios,
            asignar rutinas y realizar seguimiento
            del progreso de los clientes.
          </p>
        </header>

        <nav
          aria-label="Acceso de usuarios"
          className="mt-7 flex flex-wrap gap-3"
        >
          <Link
            href="/login"
            className="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Iniciar sesión
          </Link>

          <Link
            href="/registro"
            className="rounded-xl border border-[var(--border)] px-5 py-3 font-semibold text-slate-200 transition hover:border-cyan-400/30 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Crear cuenta
          </Link>
        </nav>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {roles.map((role) => (
            <article
              key={role.title}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:bg-[var(--surface-raised)]"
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

        <section className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="text-lg font-semibold tracking-tight">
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

        <footer className="mt-12 border-t border-[var(--border)] pt-6 text-sm text-slate-500">
          GymTrack TRL5 — Proyecto académico de
          Ingeniería de Sistemas, UNAD.
        </footer>
      </div>
    </main>
  );
}
