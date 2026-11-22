-- GYMTRACK-TRL5
-- Migracion 008: lectura segura para clientes

begin;

-- Mantener RLS activo.
alter table public.workout_plans
enable row level security;

alter table public.workout_exercises
enable row level security;

-- Permisos de lectura a usuarios autenticados.
-- Las politicas RLS determinan las filas visibles.
grant select on public.workout_plans
to authenticated;

grant select on public.workout_exercises
to authenticated;

-- Eliminar solamente las politicas de esta migracion.
drop policy if exists
  "Clients read assigned workout plans"
on public.workout_plans;

drop policy if exists
  "Clients read assigned workout exercises"
on public.workout_exercises;

-- Clientes: leer unicamente rutinas asignadas.
create policy "Clients read assigned workout plans"
on public.workout_plans
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'client'
  )
  and exists (
    select 1
    from public.client_workout_assignments cwa
    where cwa.workout_plan_id = workout_plans.id
      and cwa.client_id = (select auth.uid())
  )
);

-- Clientes: leer unicamente ejercicios
-- pertenecientes a sus rutinas asignadas.
create policy "Clients read assigned workout exercises"
on public.workout_exercises
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'client'
  )
  and exists (
    select 1
    from public.client_workout_assignments cwa
    where cwa.workout_plan_id =
          workout_exercises.workout_plan_id
      and cwa.client_id = (select auth.uid())
  )
);

commit;
