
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
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <Link
          href="/"
          className="text-sm font-bold tracking-widest text-cyan-400"
        >
          GYMTRACK
        </Link>

        <h1 className="mt-6 text-3xl font-bold">
          Iniciar sesión
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Accede a tu espacio personal.
        </p>

        {state.message && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-200"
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
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-400 disabled:opacity-60"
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
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-400 disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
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
