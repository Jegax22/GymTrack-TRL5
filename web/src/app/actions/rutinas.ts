
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const RUTA = "/dashboard/rutinas";

export async function crearRutina(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();

  const objective = String(
    formData.get("objective") ?? ""
  ).trim();

  const description = String(
    formData.get("description") ?? ""
  ).trim();

  const difficulty = String(
    formData.get("difficulty") ?? ""
  );

  const minutesRaw = String(
    formData.get("estimated_minutes") ?? ""
  );

  const estimatedMinutes = Number(minutesRaw);

  // Validaciones del servidor
  const difficulties = [
    "principiante",
    "intermedio",
    "avanzado",
  ];

  const valid =
    title.length >= 3 &&
    title.length <= 100 &&
    objective.length >= 3 &&
    objective.length <= 120 &&
    description.length <= 1000 &&
    difficulties.includes(difficulty) &&
    minutesRaw.trim() !== "" &&
    Number.isInteger(estimatedMinutes) &&
    estimatedMinutes >= 10 &&
    estimatedMinutes <= 180;

  if (!valid) {
    redirect(`${RUTA}?estado=datos-invalidos`);
  }

  const supabase = await createClient();

  // Verificar identidad.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // Consultar el rol real en PostgreSQL.
  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (profileError || profile?.role !== "instructor") {
    redirect("/dashboard");
  }

  // Crear la rutina.
  // El instructor_id nunca viene del formulario.
  const { error } = await supabase
    .from("workout_plans")
    .insert({
      instructor_id: userId,
      title,
      objective,
      description,
      difficulty,
      estimated_minutes: estimatedMinutes,
    });

  if (error) {
    console.error("GYMTRACK_WORKOUT_CREATE_ERROR", {
      code: error.code,
      message: error.message,
    });

    redirect(`${RUTA}?estado=error`);
  }

  redirect(`${RUTA}?estado=correcto`);
}
