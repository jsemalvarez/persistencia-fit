-- Quiénes manejan la plataforma: ven todos los gimnasios y no son de ninguno.
-- La app no los puede agregar: se cargan con db/super-admin.mjs.
create table super_admins (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (nombre <> ''),
  email text not null unique check (email = lower(trim(email)) and email like '%_@_%'),
  -- Vacío hasta la primera vez que entra
  usuario_id uuid unique references usuarios (id) on delete set null,
  creado_en timestamptz not null default now()
);

alter table super_admins enable row level security;
grant select, update (usuario_id) on super_admins to persistencia_app;
create policy app on super_admins to persistencia_app using (true) with check (true);

-- El super admin que está trabajando. Si nadie lo indicó, no hay ninguno.
create function super_admin_actual() returns uuid
language sql stable
return nullif(current_setting('app.super_admin_id', true), '')::uuid;

-- Cuántos socios tiene cada gimnasio, y nada más de ellos. Saltea los permisos por fila de socios,
-- por eso devuelve solo la cantidad, y solo si el que pregunta es un super admin.
create function socios_por_gimnasio() returns table (gimnasio_id uuid, cantidad int)
language sql stable security definer set search_path = ''
as $$
  select s.gimnasio_id, count(*)::int
  from public.socios s
  where exists (select from public.super_admins a where a.id = public.super_admin_actual())
  group by s.gimnasio_id
$$;
revoke execute on function socios_por_gimnasio() from public;
grant execute on function socios_por_gimnasio() to persistencia_app;

-- admin.<dominio> es el panel del super admin. Las otras quedan guardadas para más adelante.
alter table gimnasios add constraint direccion_reservada check (slug not in ('admin', 'www', 'api', 'app'));
