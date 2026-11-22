
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );
}

export async function agregarEjercicio(formData: FormData) {
  const planId = String(
    formData.get("workout_plan_id") ?? ""
  );

  const name = String(formData.get("name") ?? "").trim();

  const setsRaw = String(formData.get("sets") ?? "");
  const repetitionsRaw = String(
    formData.get("repetitions") ?? ""
  );
  const restRaw = String(
    formData.get("rest_seconds") ?? ""
  );
  const positionRaw = String(
    formData.get("position") ?? ""
  );

  const notes = String(formData.get("notes") ?? "").trim();

  // No construir redirecciones con identificadores arbitrarios.
  if (!esUuid(planId)) {
    redirect("/dashboard/rutinas");
  }

  const ruta = `/dashboard/rutinas/${planId}`;

  const sets = Number(setsRaw);
  const repetitions = Number(repetitionsRaw);
  const restSeconds = Number(restRaw);
  const position = Number(positionRaw);

  const numeroValido = (
    valor: number,
    min: number,
    max: number
  ) =>
    Number.isInteger(valor) &&
    valor >= min &&
    valor <= max;

  const valid =
    name.length >= 3 &&
    name.length <= 120 &&
    notes.length <= 500 &&
    setsRaw.trim() !== "" &&
    repetitionsRaw.trim() !== "" &&
    restRaw.trim() !== "" &&
    positionRaw.trim() !== "" &&
    numeroValido(sets, 1, 10) &&
    numeroValido(repetitions, 1, 100) &&
    numeroValido(restSeconds, 0, 600) &&
    numeroValido(position, 1, 100);

  if (!valid) {
    redirect(`${ruta}?estado=datos-invalidos`);
  }

  const supabase = await createClient();

  // Verificar identidad.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // Verificar rol real.
  const { data: perfil, error: profileError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (profileError || perfil?.role !== "instructor") {
    redirect("/dashboard");
  }

  // Comprobar que la rutina pertenece al instructor.
  const { data: rutina, error: rutinaError } =
    await supabase
      .from("workout_plans")
      .select("id")
      .eq("id", planId)
      .eq("instructor_id", userId)
      .maybeSingle();

  if (rutinaError || !rutina) {
    redirect("/dashboard/rutinas");
  }

  // Registrar el ejercicio.
  const { error } = await supabase
    .from("workout_exercises")
    .insert({
      workout_plan_id: planId,
      name,
      sets,
      repetitions,
      rest_seconds: restSeconds,
      position,
      notes,
    });

  if (error) {
    console.error("GYMTRACK_EXERCISE_ERROR", {
      code: error.code,
    });

    if (error.code === "23505") {
      redirect(`${ruta}?estado=posicion-ocupada`);
    }

    redirect(`${ruta}?estado=error`);
  }

  redirect(`${ruta}?estado=correcto`);
}
