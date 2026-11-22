
-- GYMTRACK TRL5
-- Migracion 004: rutinas de entrenamiento

begin;

-- 1. Crear la tabla.
create table public.workout_plans (
    id uuid primary key default gen_random_uuid(),

    instructor_id uuid not null
        references public.profiles(id) on delete restrict,

    title text not null
        check (char_length(btrim(title)) between 3 and 100),

    objective text not null
        check (char_length(btrim(objective)) between 3 and 120),

    description text not null default ''
        check (char_length(description) <= 1000),

    difficulty text not null
        check (
            difficulty in (
                'principiante',
                'intermedio',
                'avanzado'
            )
        ),

    estimated_minutes integer not null
        check (estimated_minutes between 10 and 180),

    created_at timestamptz not null default now()
);

-- 2. Optimizar consultas por instructor.
create index idx_workout_plans_instructor
on public.workout_plans (instructor_id);

-- 3. Funcion para identificar instructores.
create or replace function private.is_instructor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles
        where id = (select auth.uid())
          and role = 'instructor'
    );
$$;

revoke all on function private.is_instructor()
from public, anon, authenticated;

grant usage on schema private to authenticated;

grant execute on function private.is_instructor()
to authenticated;

-- 4. Activar RLS.
alter table public.workout_plans
enable row level security;

-- 5. Aplicar permisos mínimos.
revoke all on public.workout_plans
from anon, authenticated;

grant select, insert
on public.workout_plans
to authenticated;

-- 6. Instructor: consultar sus rutinas.
create policy "Instructors read own workout plans"
on public.workout_plans
for select
to authenticated
using (
    instructor_id = (select auth.uid())
    and (select private.is_instructor())
);

-- 7. Administrador: supervisar rutinas.
create policy "Admins read workout plans"
on public.workout_plans
for select
to authenticated
using (
    (select private.is_admin())
);

-- 8. Instructor: crear rutinas propias.
create policy "Instructors create own workout plans"
on public.workout_plans
for insert
to authenticated
with check (
    instructor_id = (select auth.uid())
    and (select private.is_instructor())
);

commit;
