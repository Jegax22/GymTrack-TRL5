
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Ruta del modulo que crearemos en el siguiente paso.
const RUTA = "/dashboard/asignar-rutinas";

// Validar identificadores UUID.
function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );
}

export async function asignarRutina(
  formData: FormData
): Promise<void> {
  const clientId = String(
    formData.get("client_id") ?? ""
  ).trim();

  const workoutPlanId = String(
    formData.get("workout_plan_id") ?? ""
  ).trim();

  console.log("GYMTRACK_FORM_VALIDATION", {
    clienteRecibido: Boolean(clientId),
    clienteLongitud: clientId.length,
    rutinaRecibida: Boolean(workoutPlanId),
    rutinaLongitud: workoutPlanId.length,
    clienteUuidValido: esUuid(clientId),
    rutinaUuidValido: esUuid(workoutPlanId),
  });

  // 1. Validar datos recibidos.
  if (!esUuid(clientId) || !esUuid(workoutPlanId)) {
    redirect(`${RUTA}?estado=datos-invalidos`);
  }

  const supabase = await createClient();

  // 2. Verificar identidad autenticada.
  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  // 3. Comprobar el rol real del usuario.
  const { data: perfil, error: perfilError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (perfilError || perfil?.role !== "instructor") {
    redirect("/dashboard");
  }

  // 4. Verificar que la rutina sea del instructor.
  const { data: rutina, error: rutinaError } =
    await supabase
      .from("workout_plans")
      .select("id")
      .eq("id", workoutPlanId)
      .eq("instructor_id", userId)
      .maybeSingle();

  if (rutinaError) {
    console.error("GYMTRACK_ASSIGN_PLAN_READ_ERROR", {
      code: rutinaError.code,
    });

    redirect(`${RUTA}?estado=error`);
  }

  if (!rutina) {
    redirect(`${RUTA}?estado=rutina-no-autorizada`);
  }

  // 5. Verificar que el cliente esta asignado
  // al instructor autenticado.
  const { data: vinculacion, error: vinculacionError } =
    await supabase
      .from("client_instructor_assignments")
      .select("id")
      .eq("client_id", clientId)
      .eq("instructor_id", userId)
      .maybeSingle();

  if (vinculacionError) {
    console.error("GYMTRACK_ASSIGN_CLIENT_READ_ERROR", {
      code: vinculacionError.code,
    });

    redirect(`${RUTA}?estado=error`);
  }

  if (!vinculacion) {
    redirect(`${RUTA}?estado=cliente-no-autorizado`);
  }

  // 6. Insertar la asignacion.
  // El identificador del instructor se obtiene
  // de la sesion, nunca del formulario.
  const { error: insertError } = await supabase
    .from("client_workout_assignments")
    .insert({
      client_id: clientId,
      workout_plan_id: workoutPlanId,
      assigned_by: userId,
    });

  if (insertError) {
    console.error("GYMTRACK_ASSIGN_WORKOUT_ERROR", {
      code: insertError.code,
      message: insertError.message,
    });

    // Restriccion UNIQUE: cliente + rutina.
    if (insertError.code === "23505") {
      redirect(`${RUTA}?estado=duplicado`);
    }

    redirect(`${RUTA}?estado=error`);
  }

  // 7. Confirmar operacion correcta.
  redirect(`${RUTA}?estado=correcto`);
}
