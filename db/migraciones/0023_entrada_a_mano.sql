-- "Cargar la entrada" a mano: para el socio que vino y se olvidó de mostrar su pase. Queda quién la cargó.

-- Vacíos: la leyó un equipo en la puerta, o es de antes de que hubiera entrada.
alter table ingresos
  add column cargado_en timestamptz,
  add column cargado_por uuid,
  add foreign key (cargado_por, gimnasio_id) references staff (id, gimnasio_id),
  add check ((cargado_en is null) = (cargado_por is null)),
  add check (dispositivo_id is null or cargado_por is null);

create function es_del_equipo() returns boolean
language sql stable
return exists (select from staff where id = staff_actual() and gimnasio_id = gimnasio_actual());

-- Anota que un socio vino ese día, por el reloj del gimnasio. Sin día, hoy. Se puede hasta seis días para atrás.
-- Si ese día ya tenía una entrada, devuelve esa y no agrega otra. Si en este gimnasio no está ese socio, no devuelve nada.
create function cargar_ingreso(socio uuid, dia date) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  zona text;
  hoy date;
  desde timestamptz;
  hasta timestamptz;
  ingreso uuid;
begin
  if not public.es_del_equipo() then
    raise insufficient_privilege using message = 'Solo el equipo del gimnasio puede cargar una entrada';
  end if;
  -- De a uno por socio, igual que al leer un pase: si no, dos a la vez anotan dos.
  perform from public.socios s where s.id = socio and s.gimnasio_id = public.gimnasio_actual() for no key update;
  if not found then
    return null;
  end if;
  select g.zona_horaria into zona from public.gimnasios g where g.id = public.gimnasio_actual();
  hoy := (now() at time zone zona)::date;
  dia := coalesce(dia, hoy);
  if dia not between hoy - 6 and hoy then
    raise check_violation using message = 'Ese día ya no se puede cargar', constraint = 'fuera_de_fecha';
  end if;
  desde := dia::timestamp at time zone zona;
  hasta := (dia + 1)::timestamp at time zone zona;

  select i.id into ingreso
  from public.ingresos i
  where i.socio_id = socio and i.entro_en >= desde and i.entro_en < hasta
  order by i.entro_en desc limit 1;
  if not found then
    -- La hora es la que se sabe: cuando empezó a entrenar. Si no entrenó con la app, ahora o, para otro día, el mediodía.
    insert into public.ingresos as i (gimnasio_id, socio_id, entro_en, cargado_en, cargado_por)
    values (
      public.gimnasio_actual(), socio,
      coalesce(
        (select min(s.inicio) from public.sesiones s where s.socio_id = socio and s.inicio >= desde and s.inicio < hasta),
        case when dia = hoy then now() else desde + interval '12 hours' end
      ),
      now(), public.staff_actual()
    )
    returning i.id into ingreso;
  end if;
  return ingreso;
end
$$;

-- Saca la que se cargó a mano ese día (sin día, hoy), si fue un error. Las que leyó la entrada no se tocan. Devuelve si había una.
create function quitar_ingreso(socio uuid, dia date) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_del_equipo() then
    raise insufficient_privilege using message = 'Solo el equipo del gimnasio puede quitar una entrada';
  end if;
  delete from public.ingresos i using public.gimnasios g
  where g.id = public.gimnasio_actual() and i.gimnasio_id = g.id and i.socio_id = socio
    and i.cargado_por is not null
    and (i.entro_en at time zone g.zona_horaria)::date = coalesce(quitar_ingreso.dia, (now() at time zone g.zona_horaria)::date);
  return found;
end
$$;

-- Si hoy todavía no entró. Donde nadie lee los pases no falta nada: no hay dónde mostrarlo.
create function falta_la_entrada(socio uuid) returns boolean
language sql stable
return exists (
  select from dispositivos d where d.gimnasio_id = gimnasio_actual() and d.tipo = 'entrada' and d.quitado_en is null
) and not exists (
  select from ingresos i join gimnasios g on g.id = i.gimnasio_id
  where i.socio_id = socio and i.entro_en >= date_trunc('day', now() at time zone g.zona_horaria) at time zone g.zona_horaria
);

revoke execute on function cargar_ingreso(uuid, date), quitar_ingreso(uuid, date) from public;
grant execute on function cargar_ingreso(uuid, date), quitar_ingreso(uuid, date) to persistencia_app;
