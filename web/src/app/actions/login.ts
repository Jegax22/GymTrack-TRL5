
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = {
  status: "idle" | "error";
  message: string;
};

export async function iniciarSesion(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return {
      status: "error",
      message: "Debes completar todos los campos.",
    };
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return {
        status: "error",
        message:
          "No fue posible iniciar sesión. Comprueba tus credenciales y la confirmación del correo.",
      };
    }
  } catch {
    return {
      status: "error",
      message: "Se produjo un error de conexión.",
    };
  }

  redirect("/dashboard");
}
