create table if not exists public.profiles (
    id uuid primary key
        references auth.users(id) on delete cascade,

    full_name text,

    role text not null default 'client'
        check (role in ('admin', 'instructor', 'client')),

    created_at timestamptz not null default now()
);

-- Activar seguridad a nivel de fila
alter table public.profiles
enable row level security;

-- Cada usuario autenticado puede consultar su propio perfil.
create policy "Users can read own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

-- Crear un perfil automaticamente al registrar un usuario.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (
        id,
        full_name,
        role
    )
    values (
        new.id,
        new.raw_user_meta_data ->> 'full_name',
        'client'
    );

    return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();
