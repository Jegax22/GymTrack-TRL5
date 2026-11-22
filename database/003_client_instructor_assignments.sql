
-- GYMTRACK TRL5
-- Migracion 003: asignacion de clientes a instructores

begin;

create table public.client_instructor_assignments (
    id uuid primary key default gen_random_uuid(),

    client_id uuid not null unique
        references public.profiles(id) on delete cascade,

    instructor_id uuid not null
        references public.profiles(id) on delete cascade,

    created_by uuid not null
        references public.profiles(id),

    created_at timestamptz not null default now(),

    constraint different_users
        check (client_id <> instructor_id)
);

create index idx_assignments_instructor
on public.client_instructor_assignments(instructor_id);

-- Validar que las cuentas tengan los roles correctos.
create function private.validate_assignment_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if not exists (
        select 1
        from public.profiles
        where id = new.client_id
          and role = 'client'
    ) then
        raise exception 'El usuario seleccionado no es cliente';
    end if;

    if not exists (
        select 1
        from public.profiles
        where id = new.instructor_id
          and role = 'instructor'
    ) then
        raise exception 'El usuario seleccionado no es instructor';
    end if;

    return new;
end;
$$;

revoke all on function
private.validate_assignment_roles()
from public, anon, authenticated;

create trigger validate_assignment_roles_trigger
before insert or update
on public.client_instructor_assignments
for each row
execute function private.validate_assignment_roles();

-- Activar RLS.
alter table public.client_instructor_assignments
enable row level security;

-- Eliminar permisos no requeridos.
revoke all on public.client_instructor_assignments
from anon, authenticated;

-- Usuarios autenticados pueden consultar
-- solamente las filas permitidas por RLS.
grant select on public.client_instructor_assignments
to authenticated;

-- Permiso SQL de insercion.
-- RLS restringe su uso a administradores.
grant insert on public.client_instructor_assignments
to authenticated;

create policy "Read authorized assignments"
on public.client_instructor_assignments
for select
to authenticated
using (
    (select private.is_admin())
    or instructor_id = (select auth.uid())
    or client_id = (select auth.uid())
);

create policy "Admins create assignments"
on public.client_instructor_assignments
for insert
to authenticated
with check (
    (select private.is_admin())
    and created_by = (select auth.uid())
);

commit;
