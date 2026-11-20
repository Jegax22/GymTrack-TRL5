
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
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <Link
          href="/"
          className="text-sm font-bold tracking-widest text-cyan-400"
        >
          GYMTRACK
        </Link>

        <h1 className="mt-6 text-3xl font-bold">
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
            className={`mt-6 rounded-lg border p-4 text-sm ${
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
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400 disabled:opacity-60"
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
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400 disabled:opacity-60"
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
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-400 disabled:opacity-60"
            />

            <p className="mt-2 text-xs text-slate-400">
              Utiliza una contraseña única de al menos
              12 caracteres.
            </p>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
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
