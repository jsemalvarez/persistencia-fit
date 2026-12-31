-- El admin crea y corrige los planes de su gimnasio. Un plan no se borra: se retira, porque hay cuotas que lo usan.

-- Que no haya un "Mensual" y un "mensual": al cargar una cuota no se sabría cuál elegir.
alter table planes drop constraint planes_gimnasio_id_nombre_key;
create unique index un_plan_por_nombre on planes (gimnasio_id, para_comparar(nombre));

create function crear_plan(nombre text, precio numeric, vencimiento text, activo boolean) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nuevo uuid;
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede crear planes';
  end if;
  insert into public.planes as p (gimnasio_id, nombre, precio, vencimiento, activo)
  values (public.gimnasio_actual(), crear_plan.nombre, crear_plan.precio, crear_plan.vencimiento, crear_plan.activo)
  returning p.id into nuevo;
  return nuevo;
end
$$;

-- Las cuotas ya cargadas no cambian: cada una tiene su precio y sus fechas. Devuelve si lo encontró.
create function editar_plan(cual uuid, nombre text, precio numeric, vencimiento text, activo boolean) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede editar los planes';
  end if;
  update public.planes p
  set nombre = editar_plan.nombre,
      precio = editar_plan.precio,
      vencimiento = editar_plan.vencimiento,
      activo = editar_plan.activo
  where p.id = cual and p.gimnasio_id = public.gimnasio_actual();
  return found;
end
$$;

revoke execute on function crear_plan(text, numeric, text, boolean), editar_plan(uuid, text, numeric, text, boolean) from public;
grant execute on function crear_plan(text, numeric, text, boolean), editar_plan(uuid, text, numeric, text, boolean) to persistencia_app;
