
"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  registrarCliente,
  type RegistroState,
} from "@/app/actions/registro";

const initialState: RegistroState = {
  status: "idle",
  message: "",
};

export default function RegistroPage() {
  const [state, formAction, pending] = useActionState(
    registrarCliente,
    initialState
  );

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-4 py-12 text-white">
      <section className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10">
        <Link
          href="/"
          className="text-sm font-bold tracking-widest text-cyan-400"
        >
          GYMTRACK
        </Link>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight">
          Crear cuenta
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Regístrate para gestionar tus rutinas y
          consultar tu progreso.
        </p>

        {state.message && (
          <div
            role={state.status === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mt-6 rounded-xl border p-4 text-sm ${
              state.status === "success"
                ? "border-emerald-800 bg-emerald-950 text-emerald-200"
                : "border-red-800 bg-red-950 text-red-200"
            }`}
          >
            {state.message}
          </div>
        )}

        <form action={formAction} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="nombre"
              className="mb-2 block text-sm font-medium"
            >
              Nombre completo
            </label>

            <input
              id="nombre"
              name="nombre"
              type="text"
              required
              minLength={3}
              maxLength={100}
              autoComplete="name"
              disabled={pending}
              placeholder="Tu nombre completo"
              className="ui-field disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium"
            >
              Correo electrónico
            </label>

            <input
              id="email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              disabled={pending}
              placeholder="correo@ejemplo.com"
              className="ui-field disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium"
            >
              Contraseña
            </label>

            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              disabled={pending}
              placeholder="Mínimo 12 caracteres"
              className="ui-field disabled:opacity-60"
            />

            <p className="mt-2 text-xs text-slate-400">
              Utiliza una contraseña única de al menos
              12 caracteres.
            </p>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-cyan-400 px-5 py-3.5 font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Registrando..." : "Crear mi cuenta"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          ¿Ya tienes una cuenta?{" "}
          <Link
            href="/login"
            className="font-semibold text-cyan-400 hover:underline"
          >
            Iniciar sesión
          </Link>
        </p>
      </section>
    </main>
  );
}
