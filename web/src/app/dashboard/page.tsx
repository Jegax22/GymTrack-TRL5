
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { cerrarSesion } from "@/app/actions/logout";

type Rol = "admin" | "instructor" | "client";

type Tarjeta = {
  titulo: string;
  descripcion: string;
  href?: string;
  textoBoton?: string;
};

const modulos: Record<Rol, Tarjeta[]> = {
  admin: [
    {
      titulo: "Gestión de usuarios",
      descripcion:
        "Administración de clientes, instructores y cuentas.",
      href: "/dashboard/usuarios",
      textoBoton: "Ver usuarios registrados",
    },
    {
      titulo: "Gestión de instructores",
      descripcion:
        "Organización del personal del gimnasio.",
      href: "/dashboard/asignaciones",
      textoBoton: "Asignar clientes",
    },
    {
      titulo: "Supervisión de rutinas",
      descripcion:
        "Consulta y seguimiento de los entrenamientos.",
    },
    {
      titulo: "Resumen del gimnasio",
      descripcion:
        "Indicadores generales de actividad.",
    },
  ],

  instructor: [
    {
      titulo: "Mis clientes",
      descripcion:
        "Consulta de clientes asignados.",
    },
    {
      titulo: "Crear rutinas",
      descripcion:
        "Diseño de planes de entrenamiento.",
      href: "/dashboard/rutinas",
      textoBoton: "Gestionar rutinas",
    },
    {
      titulo: "Asignar entrenamientos",
      descripcion:
        "Asignación de rutinas a clientes.",
      href: "/dashboard/asignar-rutinas",
      textoBoton: "Asignar rutinas a clientes",
    },
    {
      titulo: "Seguimiento",
      descripcion:
        "Consulta del progreso autorizado.",
    },
  ],

  client: [
    {
      titulo: "Mis rutinas",
      descripcion:
        "Consulta de los entrenamientos asignados.",
      href: "/dashboard/mis-rutinas",
      textoBoton: "Ver mis rutinas",
    },
    {
      titulo: "Mi progreso",
      descripcion:
        "Historial de mediciones personales.",
    },
    {
      titulo: "Mi perfil",
      descripcion:
        "Información de la cuenta y objetivos.",
    },
    {
      titulo: "Orientación nutricional",
      descripcion:
        "Información general sobre alimentación.",
    },
  ],
};

const nombresRol: Record<Rol, string> = {
  admin: "Administrador",
  instructor: "Instructor",
  client: "Cliente",
};

function esRolValido(rol: string): rol is Rol {
  return (
    rol === "admin" ||
    rol === "instructor" ||
    rol === "client"
  );
}

function PanelRol({
  nombre,
  rol,
}: {
  nombre: string;
  rol: Rol;
}) {
  const tarjetas = modulos[rol];

  return (
    <>
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Panel de {nombresRol[rol]}
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Bienvenido, {nombre}
        </h1>

        <p className="mt-3 text-slate-400">
          Accede a las funcionalidades disponibles
          para tu perfil dentro de GymTrack.
        </p>
      </div>

      <section className="mb-8 rounded-xl border border-cyan-900 bg-cyan-950/30 p-5">
        <p className="text-sm text-cyan-300">
          Sesión autenticada
        </p>

        <p className="mt-2 text-sm text-slate-300">
          Rol asignado:{" "}
          <span className="font-semibold text-white">
            {nombresRol[rol]}
          </span>
        </p>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        {tarjetas.map((tarjeta) => (
          <article
            key={tarjeta.titulo}
            className="rounded-xl border border-slate-800 bg-slate-900 p-6"
          >
            <div className="mb-4 h-1 w-12 rounded-full bg-cyan-500" />

            <h2 className="text-xl font-semibold">
              {tarjeta.titulo}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              {tarjeta.descripcion}
            </p>

            {tarjeta.href && tarjeta.textoBoton ? (
              <Link
                href={tarjeta.href}
                className="mt-5 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                {tarjeta.textoBoton}
              </Link>
            ) : (
              <span className="mt-6 inline-block rounded-md border border-slate-700 px-3 py-2 text-xs text-slate-400">
                Módulo en desarrollo
              </span>
            )}
          </article>
        ))}
      </section>
    </>
  );
}

async function ContenidoDashboard() {
  // Evitar consultas de sesión durante el prerenderizado.
  await connection();

  const supabase = await createClient();

  // 1. Comprobar la identidad autenticada.
  const { data, error: authError } =
    await supabase.auth.getClaims();

  const userId = data?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // 2. Consultar el perfil desde PostgreSQL.
  const { data: perfil, error: profileError } =
    await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", userId)
      .single();

  if (profileError || !perfil) {
    return (
      <section className="rounded-xl border border-red-900 bg-red-950/30 p-6">
        <h1 className="text-xl font-semibold">
          No se pudo cargar el perfil
        </h1>

        <p className="mt-3 text-sm text-slate-300">
          Verifica que tu cuenta tenga un perfil
          válido en GymTrack.
        </p>
      </section>
    );
  }

  // 3. Validar que el rol sea reconocido.
  if (!esRolValido(perfil.role)) {
    return (
      <section className="rounded-xl border border-red-900 bg-red-950/30 p-6">
        <h1 className="text-xl font-semibold">
          Rol no reconocido
        </h1>

        <p className="mt-3 text-sm text-slate-300">
          Contacta con el administrador del sistema.
        </p>
      </section>
    );
  }

  // 4. Renderizar el panel correspondiente.
  return (
    <PanelRol
      nombre={perfil.full_name || "Usuario"}
      rol={perfil.role}
    />
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 p-6">
          <Link
            href="/"
            className="text-xl font-bold text-cyan-400"
          >
            GYMTRACK
          </Link>

          <form action={cerrarSesion}>
            <button
              type="submit"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium transition hover:border-red-500 hover:bg-red-500/10 hover:text-red-300"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <Suspense
          fallback={
            <p className="text-slate-400">
              Verificando sesión y cargando panel...
            </p>
          }
        >
          <ContenidoDashboard />
        </Suspense>
      </div>
    </main>
  );
}
