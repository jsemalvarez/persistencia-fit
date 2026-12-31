-- Supabase publica una API con todo lo que hay en public, y a estos tres roles les da permiso sobre cada tabla y cada función nueva.
-- No la usamos: a los datos se entra solo por la app, que tiene su propio rol. En Docker estos no existen, y esto no hace nada.
do $$
declare
  rol text;
begin
  for rol in select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role') loop
    execute format('revoke usage on schema public from public, %I', rol); -- sin esto no llegan a nada de lo que hay adentro
    execute format('alter default privileges in schema public revoke all on tables from %I', rol);
    execute format('alter default privileges in schema public revoke all on sequences from %I', rol);
    execute format('alter default privileges in schema public revoke all on functions from %I', rol);
    execute format('revoke all on all tables in schema public from %I', rol);
    execute format('revoke all on all sequences in schema public from %I', rol);
    execute format('revoke all on all functions in schema public from %I', rol);
  end loop;
end
$$;
