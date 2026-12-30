-- Quienes trabajan en un gimnasio, y cómo se crea uno.

create table staff (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null references gimnasios (id),
  rol text not null check (rol in ('admin', 'instructor', 'recepcion')),
  nombre text not null check (nombre <> ''),
  apellido text not null check (apellido <> ''),
  email text not null check (email = lower(trim(email)) and email like '%_@_%'),
  -- Vacío hasta la primera vez que entra
  usuario_id uuid references usuarios (id) on delete set null,
  creado_en timestamptz not null default now(),
  unique (gimnasio_id, email),
  unique (gimnasio_id, usuario_id)
);
create index on staff (usuario_id);

create function es_super_admin() returns boolean
language sql stable
return exists (select from super_admins where id = super_admin_actual());

-- En un gimnasio se ve el suyo. El super admin ve el de todos, porque es quien carga a los admin.
alter table staff enable row level security;
grant select on staff to persistencia_app;
create policy del_gimnasio on staff for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
create policy super_admin on staff for select to persistencia_app using ((select es_super_admin()));

-- Un gimnasio nace con su admin: o se crean los dos, o ninguno. La app no puede agregar gimnasios
-- por otro camino, y este lo puede usar solo un super admin.
create function crear_gimnasio(nombre text, direccion text, admin_nombre text, admin_apellido text, admin_email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nuevo uuid;
begin
  if not exists (select from public.super_admins a where a.id = public.super_admin_actual()) then
    raise insufficient_privilege using message = 'Solo un super admin puede crear gimnasios';
  end if;
  insert into public.gimnasios (nombre, slug)
  values (crear_gimnasio.nombre, crear_gimnasio.direccion)
  returning id into nuevo;
  insert into public.staff (gimnasio_id, rol, nombre, apellido, email)
  values (nuevo, 'admin', admin_nombre, admin_apellido, admin_email);
  return nuevo;
end
$$;
revoke execute on function crear_gimnasio(text, text, text, text, text) from public;
grant execute on function crear_gimnasio(text, text, text, text, text) to persistencia_app;

-- Lo más largo que puede ser cada parte de una dirección web
alter table gimnasios add constraint direccion_larga check (length(slug) <= 63);
