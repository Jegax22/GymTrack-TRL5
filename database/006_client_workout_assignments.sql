
-- GYMTRACK-TRL5
-- Migracion 006: asignacion de rutinas a clientes
-- Ejecutar una sola vez.

begin;

-- 1. Crear la tabla de asignaciones.

create table public.client_workout_assignments (
    id uuid primary key default gen_random_uuid(),

    client_id uuid not null
        references public.profiles(id)
        on delete cascade,

    workout_plan_id uuid not null
        references public.workout_plans(id)
        on delete cascade,

    assigned_by uuid not null
        references public.profiles(id),

    assigned_at timestamptz not null default now(),

    constraint unique_client_workout
        unique (client_id, workout_plan_id)
);

-- 2. Indices para las consultas.

create index idx_client_workout_client
on public.client_workout_assignments(client_id);

create index idx_client_workout_instructor
on public.client_workout_assignments(assigned_by);

-- 3. Habilitar seguridad por filas.

alter table public.client_workout_assignments
enable row level security;

-- 4. Aplicar privilegios SQL minimos.

revoke all on public.client_workout_assignments
from anon, authenticated;

grant select, insert
on public.client_workout_assignments
to authenticated;

-- 5. El administrador puede supervisar
-- todas las asignaciones.

create policy "Admins read client workouts"
on public.client_workout_assignments
for select
to authenticated
using (
    (select private.is_admin())
);

-- 6. Los instructores pueden consultar
-- las asignaciones que realizaron.

create policy "Instructors read assigned workouts"
on public.client_workout_assignments
for select
to authenticated
using (
    assigned_by = (select auth.uid())
    and (select private.is_instructor())
);

-- 7. Cada cliente puede consultar
-- solamente sus asignaciones.

create policy "Clients read own assigned workouts"
on public.client_workout_assignments
for select
to authenticated
using (
    client_id = (select auth.uid())
);

-- 8. Crear asignaciones:
-- Solo instructores autenticados.
-- Solo rutinas de su propiedad.
-- Solo clientes vinculados a ese instructor.

create policy "Instructors assign own workouts"
on public.client_workout_assignments
for insert
to authenticated
with check (
    assigned_by = (select auth.uid())

    and (select private.is_instructor())

    and exists (
        select 1
        from public.workout_plans wp
        inner join public.client_instructor_assignments cia
            on cia.instructor_id = wp.instructor_id
        where wp.id = workout_plan_id
          and cia.client_id = client_id
          and wp.instructor_id = (select auth.uid())
    )
);

commit;
