-- El admin suma y corrige a los de su equipo. Igual que con los socios, la app no puede hacerlo por otro camino.

create function crear_staff(rol text, nombre text, apellido text, email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nuevo uuid;
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede sumar personal';
  end if;
  insert into public.staff as s (gimnasio_id, rol, nombre, apellido, email)
  values (public.gimnasio_actual(), crear_staff.rol, crear_staff.nombre, crear_staff.apellido, crear_staff.email)
  returning s.id into nuevo;
  return nuevo;
end
$$;

-- Nadie se cambia a sí mismo el correo ni el rol: así siempre queda un admin que puede entrar.
-- Si le cambian el correo a otro, la sesión que tenía abierta deja de servir. Devuelve si lo encontró.
create function editar_staff(quien uuid, rol text, nombre text, apellido text, email text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- De a uno por gimnasio: si no, dos admins que se sacan a la vez dejan al gimnasio sin ninguno.
  perform from public.gimnasios g where g.id = public.gimnasio_actual() for no key update;
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede editar al personal';
  end if;
  if exists (
    select from public.staff s
    where s.id = quien and s.id = public.staff_actual() and (s.rol, s.email) is distinct from (editar_staff.rol, editar_staff.email)
  ) then
    raise check_violation using message = 'El correo y el rol propios los cambia otro admin', constraint = 'staff_a_si_mismo';
  end if;
  update public.staff s
  set rol = editar_staff.rol,
      nombre = editar_staff.nombre,
      apellido = editar_staff.apellido,
      email = editar_staff.email,
      usuario_id = case when s.email = editar_staff.email then s.usuario_id end
  where s.id = quien and s.gimnasio_id = public.gimnasio_actual();
  return found;
end
$$;

revoke execute on function crear_staff(text, text, text, text), editar_staff(uuid, text, text, text, text) from public;
grant execute on function crear_staff(text, text, text, text), editar_staff(uuid, text, text, text, text) to persistencia_app;
