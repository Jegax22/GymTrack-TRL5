"use server";

import { createClient } from "@/lib/supabase/server";
import { headers } from "next/headers";

function getAllowedOrigin(requestHeaders: Headers) {
  const deploymentOrigin =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL ??
    process.env.DEPLOY_PRIME_URL ??
    process.env.URL;

  if (deploymentOrigin) {
    const url = new URL(
      deploymentOrigin.includes("://")
        ? deploymentOrigin
        : `https://${deploymentOrigin}`
    );

    if (url.protocol === "https:") {
      return url.origin;
    }
  }

  const requestOrigin = requestHeaders.get("origin");

  if (requestOrigin) {
    const url = new URL(requestOrigin);

    if (
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    ) {
      return url.origin;
    }
  }

  const host = requestHeaders.get("host");

  if (host?.startsWith("localhost:") || host?.startsWith("127.0.0.1:")) {
    return `http://${host}`;
  }

  throw new Error("No se pudo determinar un origen de redirección permitido.");
}

export type RegistroState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function registrarCliente(
  _previousState: RegistroState,
  formData: FormData
): Promise<RegistroState> {
  const nombre = String(formData.get("nombre") ?? "").trim();

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  const password = String(formData.get("password") ?? "");

  // Validar el nombre
  if (nombre.length < 3 || nombre.length > 100) {
    return {
      status: "error",
      message: "El nombre debe tener entre 3 y 100 caracteres.",
    };
  }

  // Validar el correo
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return {
      status: "error",
      message: "Introduce un correo electrónico válido.",
    };
  }

  // Validar la longitud de la contraseña
  if (password.length < 12 || password.length > 128) {
    return {
      status: "error",
      message: "La contraseña debe tener entre 12 y 128 caracteres.",
    };
  }

  try {
    const supabase = await createClient();
    const origin = getAllowedOrigin(await headers());

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: nombre,
        },
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });

    if (error) {
      console.error("GYMTRACK_REGISTRO_ERROR", {
        code: error.code,
        message: error.message,
      });

      return {
        status: "error",
        message:
          "No fue posible completar la solicitud de registro. Revisa los datos e inténtalo más tarde.",
      };
    }

    return {
      status: "success",
      message:
        "Solicitud procesada. Si el registro es válido, recibirás instrucciones para confirmar tu correo. Revisa también la carpeta de spam.",
    };
  } catch (error) {
    console.error("GYMTRACK_REGISTRO_EXCEPTION", {
      name: error instanceof Error ? error.name : "UnknownError",
      message:
        error instanceof Error ? error.message.slice(0, 200) : "Unknown error",
    });

    return {
      status: "error",
      message:
        "Se produjo un problema de comunicación. Inténtalo nuevamente.",
    };
  }
}
