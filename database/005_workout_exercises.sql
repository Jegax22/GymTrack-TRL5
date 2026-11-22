
-- GYMTRACK TRL5
-- Migracion 005: ejercicios de las rutinas
-- Ejecutar una sola vez.

begin;

create table public.workout_exercises (
    id uuid primary key default gen_random_uuid(),

    workout_plan_id uuid not null
        references public.workout_plans(id)
        on delete cascade,

    name text not null
        check (
            char_length(btrim(name)) between 3 and 120
        ),

    sets integer not null
        check (sets between 1 and 10),

    repetitions integer not null
        check (repetitions between 1 and 100),

    rest_seconds integer not null default 60
        check (rest_seconds between 0 and 600),

    position integer not null
        check (position between 1 and 100),

    notes text not null default ''
        check (char_length(notes) <= 500),

    created_at timestamptz not null default now(),

    constraint unique_exercise_position
        unique (workout_plan_id, position)
);

-- Optimizar la lectura ordenada.
create index idx_workout_exercises_plan
on public.workout_exercises (workout_plan_id);

-- Activar Row Level Security.
alter table public.workout_exercises
enable row level security;

-- Evitar privilegios innecesarios.
revoke all on public.workout_exercises
from anon, authenticated;

-- Permisos SQL.
-- Las politicas RLS controlan cada operacion.
grant select, insert
on public.workout_exercises
to authenticated;

-- El instructor puede leer ejercicios
-- de sus propias rutinas.
create policy "Instructors read own exercises"
on public.workout_exercises
for select
to authenticated
using (
    exists (
        select 1
        from public.workout_plans wp
        where wp.id = workout_plan_id
          and wp.instructor_id = (select auth.uid())
          and (select private.is_instructor())
    )
);

-- El administrador puede supervisar los ejercicios.
create policy "Admins read workout exercises"
on public.workout_exercises
for select
to authenticated
using (
    (select private.is_admin())
);

-- El instructor puede agregar ejercicios
-- solamente a rutinas de su propiedad.
create policy "Instructors create own exercises"
on public.workout_exercises
for insert
to authenticated
with check (
    exists (
        select 1
        from public.workout_plans wp
        where wp.id = workout_plan_id
          and wp.instructor_id = (select auth.uid())
          and (select private.is_instructor())
    )
);

commit;
