
"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  iniciarSesion,
  type LoginState,
} from "@/app/actions/login";

const initialState: LoginState = {
  status: "idle",
  message: "",
};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(
    iniciarSesion,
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
          Iniciar sesión
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Accede a tu espacio personal.
        </p>

        {state.message && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200"
          >
            {state.message}
          </div>
        )}

        <form action={formAction} className="mt-8 space-y-5">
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
              autoComplete="email"
              disabled={pending}
              placeholder="correo@ejemplo.com"
              className="ui-field text-white disabled:opacity-60"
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
              autoComplete="current-password"
              disabled={pending}
              placeholder="Tu contraseña"
              className="ui-field text-white disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-cyan-400 px-5 py-3.5 font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Verificando..." : "Iniciar sesión"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          ¿No tienes cuenta?{" "}
          <Link
            href="/registro"
            className="font-semibold text-cyan-400"
          >
            Crear cuenta
          </Link>
        </p>
      </section>
    </main>
  );
}
