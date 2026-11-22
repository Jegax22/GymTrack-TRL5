
-- GYMTRACK TRL5
-- Migracion 007: consulta de clientes vinculados

begin;

create policy "Instructors read assigned client profiles"
on public.profiles
for select
to authenticated
using (
    role = 'client'
    and exists (
        select 1
        from public.client_instructor_assignments cia
        where cia.client_id = profiles.id
          and cia.instructor_id = (select auth.uid())
    )
);

commit;
