-- Quitar una cuota mal cargada. No se borra, para que se sepa quién la quitó, pero deja de contar: es como si no se hubiera cargado.
-- No es lo mismo que una cancelada, que se pagó y se cortó antes de tiempo.

alter table suscripciones
  add column quitada_en timestamptz,
  add column quitada_por uuid,
  add foreign key (quitada_por, gimnasio_id) references staff (id, gimnasio_id),
  add check ((quitada_en is null) = (quitada_por is null));

-- Quita la última cuota de un socio. Se va de la última para atrás: si no, quedarían días sin cubrir que ya no se podrían cargar.
-- Devuelve si estaba.
create function quitar_cuota(socio uuid, cuota uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  ultima uuid;
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede quitar una cuota';
  end if;
  -- De a uno por socio, igual que al cargar: si no, otro admin podría cargar la que sigue a la que se está quitando.
  perform from public.socios s where s.id = socio and s.gimnasio_id = public.gimnasio_actual() for no key update;
  if not found or not exists (select from public.suscripciones s where s.id = cuota and s.socio_id = socio and s.quitada_en is null) then
    return false;
  end if;
  select s.id into ultima from public.suscripciones s
  where s.socio_id = socio and s.quitada_en is null
  order by s.desde desc, s.cancelada_en desc nulls first, s.hasta desc limit 1;
  if ultima <> cuota then
    raise check_violation using message = 'Después de esa hay otra cuota', constraint = 'no_es_la_ultima';
  end if;

  update public.suscripciones s set quitada_en = now(), quitada_por = public.staff_actual() where s.id = cuota;
  return true;
end
$$;

revoke execute on function quitar_cuota(uuid, uuid) from public;
grant execute on function quitar_cuota(uuid, uuid) to persistencia_app;

-- La de siempre, sin contar las quitadas: así se puede cargar bien la que estaba mal.
create or replace function cargar_cuota(socio uuid, plan uuid, desde date, hasta date, precio numeric, medio text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nueva uuid;
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede cargar una cuota';
  end if;
  -- De a uno por socio: si no, dos admins a la vez cargan dos veces el mismo mes.
  perform from public.socios s where s.id = socio and s.gimnasio_id = public.gimnasio_actual() for no key update;
  if not found then
    return null;
  end if;
  -- Puede empezar el día en que vence la anterior, y tiene que llegar más lejos.
  if exists (
    select from public.suscripciones s
    where s.socio_id = socio and s.cancelada_en is null and s.quitada_en is null
      and (public.vence_el(s.id, s.hasta) > cargar_cuota.desde or public.vence_el(s.id, s.hasta) >= cargar_cuota.hasta)
  ) then
    raise check_violation using message = 'Ya tiene una cuota que cubre esos días', constraint = 'cuota_encimada';
  end if;

  insert into public.suscripciones as s (gimnasio_id, socio_id, plan_id, desde, hasta, precio)
  values (public.gimnasio_actual(), socio, plan, cargar_cuota.desde, cargar_cuota.hasta, cargar_cuota.precio)
  returning s.id into nueva;
  insert into public.pagos (gimnasio_id, suscripcion_id, fecha, monto, medio, cargado_por)
  select g.id, nueva, (now() at time zone g.zona_horaria)::date, cargar_cuota.precio, cargar_cuota.medio, public.staff_actual()
  from public.gimnasios g where g.id = public.gimnasio_actual();
  return nueva;
end
$$;
