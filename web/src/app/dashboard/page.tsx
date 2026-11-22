
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";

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
        <p className="ui-eyebrow">
          Panel de {nombresRol[rol]}
        </p>

        <h1 className="ui-title mt-3">
          Bienvenido, {nombre}
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
          Accede a las funcionalidades disponibles
          para tu perfil dentro de GymTrack.
        </p>
      </div>

      <section className="ui-panel-muted mb-8 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-[var(--accent)]">
          Sesión autenticada
        </p>

        <p className="mt-2 text-sm text-slate-300">
          Rol asignado:{" "}
          <span className="font-semibold text-white">
            {nombresRol[rol]}
          </span>
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {tarjetas.map((tarjeta) => (
          <article
            key={tarjeta.titulo}
            className="ui-panel group p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-raised)]"
          >
            <div className="mb-5 h-1 w-8 bg-[var(--accent)]" />

            <h2 className="text-lg font-semibold text-white">
              {tarjeta.titulo}
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              {tarjeta.descripcion}
            </p>

            {tarjeta.href && tarjeta.textoBoton ? (
              <Link
                href={tarjeta.href}
                className="ui-primary mt-6 inline-flex px-4 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {tarjeta.textoBoton}
              </Link>
            ) : (
              <span className="mt-6 inline-block rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-slate-500">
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
      <section className="ui-panel border-red-400/30 bg-red-950/20 p-6">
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
      <section className="ui-panel border-red-400/30 bg-red-950/20 p-6">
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
    <DashboardShell role={perfil.role} activeHref="/dashboard">
      <PanelRol
        nombre={perfil.full_name || "Usuario"}
        rol={perfil.role}
      />
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--background)] px-5 py-10 text-slate-400 sm:px-8">
          Verificando sesión y cargando panel...
        </main>
      }
    >
      <ContenidoDashboard />
    </Suspense>
  );
}
