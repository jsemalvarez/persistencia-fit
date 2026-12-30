-- El admin crea y corrige a sus socios. La app no puede hacerlo por otro camino: estas funciones
-- revisan que quien pide sea admin del gimnasio en el que está trabajando.

-- Quién del personal está trabajando. Si nadie lo indicó, no hay nadie.
create function staff_actual() returns uuid
language sql stable
return nullif(current_setting('app.staff_id', true), '')::uuid;

create function es_admin() returns boolean
language sql stable
return exists (
  select from staff where id = staff_actual() and gimnasio_id = gimnasio_actual() and rol = 'admin'
);

-- Queda dado de alta hoy, por el reloj del gimnasio.
create function crear_socio(nombre text, apellido text, email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nuevo uuid;
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede crear socios';
  end if;
  insert into public.socios as s (gimnasio_id, nombre, apellido, email, fecha_alta)
  select g.id, crear_socio.nombre, crear_socio.apellido, crear_socio.email, (now() at time zone g.zona_horaria)::date
  from public.gimnasios g where g.id = public.gimnasio_actual()
  returning s.id into nuevo;
  return nuevo;
end
$$;

-- Si le cambian el correo, la sesión que tenía abierta deja de servir: puede que el correo anterior fuera de otra persona.
-- Devuelve si lo encontró.
create function editar_socio(socio uuid, nombre text, apellido text, email text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede editar socios';
  end if;
  update public.socios s
  set nombre = editar_socio.nombre,
      apellido = editar_socio.apellido,
      email = editar_socio.email,
      usuario_id = case when s.email is not distinct from editar_socio.email then s.usuario_id end
  where s.id = socio and s.gimnasio_id = public.gimnasio_actual();
  return found;
end
$$;

revoke execute on function crear_socio(text, text, text), editar_socio(uuid, text, text, text) from public;
grant execute on function crear_socio(text, text, text), editar_socio(uuid, text, text, text) to persistencia_app;
