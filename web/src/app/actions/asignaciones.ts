
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const RUTA = "/dashboard/asignaciones";

function esUuid(valor: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor
  );
}

export async function asignarInstructor(formData: FormData) {
  const clienteId = String(formData.get("client_id") ?? "");
  const instructorId = String(formData.get("instructor_id") ?? "");

  if (
    !esUuid(clienteId) ||
    !esUuid(instructorId) ||
    clienteId === instructorId
  ) {
    redirect(`${RUTA}?estado=datos-invalidos`);
  }

  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) {
    redirect("/login");
  }

  const { data: perfil, error: profileError } =
    await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

  if (profileError || perfil?.role !== "admin") {
    redirect("/dashboard");
  }

  const { error } = await supabase
    .from("client_instructor_assignments")
    .insert({
      client_id: clienteId,
      instructor_id: instructorId,
      created_by: userId,
    });

  if (error) {
    console.error("GYMTRACK_ASSIGNMENT_ERROR", {
      code: error.code,
    });

    if (error.code === "23505") {
      redirect(`${RUTA}?estado=duplicado`);
    }

    redirect(`${RUTA}?estado=error`);
  }

  redirect(`${RUTA}?estado=correcto`);
}
