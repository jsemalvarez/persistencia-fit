-- "Ajustar la carga" y "Cambiar el ejercicio" desde la sala: solo por hoy, o también en la rutina.

-- Si le cambian algo, su entrenamiento pasa a tener una copia del día, que usa solo él. No tiene orden: en la rutina no se ve.
-- plan_id es el día que sigue: esa copia o, si nadie le tocó nada, el de la rutina.
-- Desde Postgres 17.12 no se agrega una columna calculada si una función recibe la fila entera: se saca y se vuelve a crear, igual que en la 0018.
drop function sigue_en_pie(sesiones);
alter table sesiones
  add column dia_de_hoy_id uuid,
  add foreign key (dia_de_hoy_id, gimnasio_id) references rutina_dias (id, gimnasio_id),
  add column plan_id uuid generated always as (coalesce(dia_de_hoy_id, rutina_dia_id)) stored;
create index on sesiones (dia_de_hoy_id);

create function sigue_en_pie(cual sesiones) returns boolean
language sql stable set search_path = ''
return exists (
  select from public.rutina_dias d join public.rutinas r on r.id = d.rutina_id
  where d.id = cual.rutina_dia_id and d.orden is not null and r.activa
) and now() - interval '4 hours' < greatest(
  cual.inicio,
  (select max(h.registrada_en) from public.series h where h.sesion_id = cual.id)
);
revoke execute on function sigue_en_pie(sesiones) from public;
grant execute on function sigue_en_pie(sesiones) to persistencia_app;

-- Se llenan solo en esas copias: a cuál reemplaza y quién lo cambió, y quién ajustó la carga.
alter table rutina_ejercicios
  add column en_lugar_de uuid references ejercicios (id),
  add column cambiado_por uuid,
  add column ajustado_por uuid,
  add foreign key (cambiado_por, gimnasio_id) references staff (id, gimnasio_id),
  add foreign key (ajustado_por, gimnasio_id) references staff (id, gimnasio_id),
  add check ((en_lugar_de is null) = (cambiado_por is null)),
  -- La misma regla de antes, pero mira al final de cada cambio: así se le puede hacer lugar a uno en el medio.
  drop constraint rutina_ejercicios_rutina_dia_id_orden_key,
  add unique (rutina_dia_id, orden) deferrable;
create index on rutina_ejercicios (en_lugar_de);

-- Lo planificado de un ejercicio, serie por serie, sean iguales o distintas: [{ min, max, peso }]
create function series_planificadas(cual rutina_ejercicios) returns jsonb
language sql stable set search_path = ''
return (
  select jsonb_agg(jsonb_build_object(
    'min', coalesce(s.reps_min, cual.reps_min),
    'max', coalesce(s.reps_max, cual.reps_max),
    'peso', coalesce(s.peso_sugerido_kg, cual.peso_sugerido_kg)
  ) order by n.numero)
  from generate_series(1, cual.series_objetivo) as n (numero)
  left join public.rutina_series s on s.rutina_ejercicio_id = cual.id and s.numero = n.numero
);

-- De esas series, las que van de una a otra
create function tramo(series jsonb, desde integer, hasta integer) returns jsonb
language sql immutable
return (
  select coalesce(jsonb_agg(s.serie order by s.numero), '[]')
  from jsonb_array_elements(series) with ordinality as s (serie, numero) where s.numero between desde and hasta
);

create function con_peso(series jsonb, peso numeric) returns jsonb
language sql immutable
return (
  select coalesce(jsonb_agg(s.serie || jsonb_build_object('peso', peso) order by s.numero), '[]')
  from jsonb_array_elements(series) with ordinality as s (serie, numero)
);

create function son_iguales(series jsonb) returns boolean
language sql immutable
return (select count(distinct s.serie) < 2 from jsonb_array_elements(series) as s (serie));

-- Lo contrario de series_planificadas: deja un ejercicio con esas series. El detalle se guarda solo si son distintas.
create function poner_series(cual uuid, series jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.rutina_ejercicios p
  set series_objetivo = jsonb_array_length(series), reps_min = s.menos, reps_max = s.mas,
    peso_sugerido_kg = case when public.son_iguales(series) then (series -> 0 ->> 'peso')::numeric end
  from (select min((e ->> 'min')::smallint) as menos, max((e ->> 'max')::smallint) as mas from jsonb_array_elements(series) e) s
  where p.id = cual;

  delete from public.rutina_series s where s.rutina_ejercicio_id = cual;
  insert into public.rutina_series (gimnasio_id, rutina_ejercicio_id, numero, reps_min, reps_max, peso_sugerido_kg)
  select p.gimnasio_id, p.id, s.numero, (s.serie ->> 'min')::smallint, (s.serie ->> 'max')::smallint, (s.serie ->> 'peso')::numeric
  from public.rutina_ejercicios p cross join jsonb_array_elements(series) with ordinality as s (serie, numero)
  where p.id = cual and not public.son_iguales(series);
end
$$;

-- El entrenamiento al que alguien del equipo le va a cambiar algo, o nada si no es de este gimnasio.
-- Primero se queda con el socio y después con su entrenamiento, igual que al empezar uno: si llegan dos pedidos a la vez, se esperan.
create function para_cambiar(cual uuid) returns sesiones
language plpgsql set search_path = ''
as $$
declare
  esta public.sesiones;
begin
  if not public.arma_rutinas() then
    raise insufficient_privilege using message = 'Solo un admin o un instructor del gimnasio puede cambiar lo que hace un socio';
  end if;
  perform from public.socios o
  where o.id = (select s.socio_id from public.sesiones s where s.id = cual and s.gimnasio_id = public.gimnasio_actual())
  for no key update;
  select s.* into esta from public.sesiones s where s.id = cual and s.gimnasio_id = public.gimnasio_actual() for no key update;
  return esta;
end
$$;

-- La copia del día para ese entrenamiento. Si ya tenía, es la misma.
create function dia_de_hoy(sesion uuid) returns uuid
language plpgsql set search_path = ''
as $$
declare
  esta public.sesiones;
  copia uuid;
begin
  select s.* into esta from public.sesiones s where s.id = sesion;
  if esta.dia_de_hoy_id is not null then
    return esta.dia_de_hoy_id;
  end if;
  insert into public.rutina_dias as d (gimnasio_id, rutina_id, orden, nombre)
  select o.gimnasio_id, o.rutina_id, null, o.nombre from public.rutina_dias o where o.id = esta.rutina_dia_id
  returning d.id into copia;

  insert into public.rutina_ejercicios
    (gimnasio_id, rutina_dia_id, ejercicio_id, orden, series_objetivo, reps_min, reps_max, peso_sugerido_kg, descanso_sugerido_seg, notas)
  select p.gimnasio_id, copia, p.ejercicio_id, p.orden, p.series_objetivo, p.reps_min, p.reps_max, p.peso_sugerido_kg, p.descanso_sugerido_seg, p.notas
  from public.rutina_ejercicios p where p.rutina_dia_id = esta.rutina_dia_id;

  insert into public.rutina_series (gimnasio_id, rutina_ejercicio_id, numero, reps_min, reps_max, peso_sugerido_kg)
  select s.gimnasio_id, nuevo.id, s.numero, s.reps_min, s.reps_max, s.peso_sugerido_kg
  from public.rutina_ejercicios p
  join public.rutina_series s on s.rutina_ejercicio_id = p.id
  join public.rutina_ejercicios nuevo on nuevo.rutina_dia_id = copia and nuevo.ejercicio_id = p.ejercicio_id
  where p.rutina_dia_id = esta.rutina_dia_id;

  update public.sesiones s set dia_de_hoy_id = copia where s.id = sesion;
  return copia;
end
$$;

-- Un ejercicio de ese día en la rutina que el socio usa, o nada si no está o si mientras tanto le cargaron otra.
create function en_su_rutina(dia uuid, ejercicio uuid) returns rutina_ejercicios
language sql stable set search_path = ''
as $$
  select p.* from public.rutina_ejercicios p
  join public.rutina_dias d on d.id = p.rutina_dia_id
  join public.rutinas r on r.id = d.rutina_id
  where d.id = $1 and p.ejercicio_id = $2 and d.orden is not null and r.activa;
$$;

-- Cambia la carga de las series que le faltan. Las que ya hizo no se tocan. Si las que faltan son distintas entre sí, cambia solo la que sigue:
-- por eso viene cuál es, y si mientras tanto ya la hizo, avisa. "Siempre" lo deja también en su rutina: ahí, si son todas iguales, van todas.
-- Devuelve falso si ese ejercicio ya no está en lo que tiene que hacer.
create function ajustar_carga(sesion uuid, ejercicio uuid, serie integer, peso numeric, siempre boolean) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  esta constant public.sesiones := public.para_cambiar(sesion);
  entrena constant boolean := esta.fin is null and public.sigue_en_pie(esta);
  este public.rutina_ejercicios;
  suyo public.rutina_ejercicios;
  plan jsonb;
  total integer;
  desde integer;
  hasta integer;
  corrido integer;
begin
  select p.* into este from public.rutina_ejercicios p where p.rutina_dia_id = esta.plan_id and p.ejercicio_id = ajustar_carga.ejercicio;
  if not found then
    return false;
  end if;
  plan := public.series_planificadas(este);
  total := este.series_objetivo;
  desde := serie; -- si ya terminó de entrenar, vale la que estaba mirando
  if entrena then
    select count(*) + 1 into desde from public.series h where h.sesion_id = esta.id and h.ejercicio_id = este.ejercicio_id;
  end if;
  hasta := case when public.son_iguales(public.tramo(plan, desde, total)) then total else desde end;

  -- La que estaba mirando es otra, y desde ahí no son todas iguales: esa carga no era para esta.
  if (not siempre and (not entrena or desde > total)) or (desde <> serie and not public.son_iguales(public.tramo(plan, least(desde, serie), total))) then
    raise check_violation using message = 'Esa serie ya la hizo', constraint = 'ya_la_hizo';
  end if;
  suyo := public.en_su_rutina(esta.rutina_dia_id, este.ejercicio_id);
  if siempre and suyo.id is null then
    raise check_violation using message = 'Ese ejercicio no está en su rutina', constraint = 'fuera_de_la_rutina';
  end if;

  if entrena then
    perform public.dia_de_hoy(esta.id); -- aunque cambie solo la rutina: lo que ya hizo hoy no se mueve
  end if;
  if entrena and desde <= total then
    -- En las que ya hizo queda el peso que usó. Así se nota que la que sigue es otra carga, y arranca con esa.
    select jsonb_agg(p.serie || jsonb_build_object('peso', h.peso_kg) order by p.numero) into plan
    from jsonb_array_elements(public.tramo(plan, 1, desde - 1)) with ordinality as p (serie, numero)
    join public.series h on h.sesion_id = esta.id and h.ejercicio_id = este.ejercicio_id and h.numero = p.numero;
    select coalesce(plan, '[]') || public.con_peso(public.tramo(todas, desde, hasta), peso) || public.tramo(todas, hasta + 1, total) into plan
    from (select public.series_planificadas(este)) as t (todas);
    update public.rutina_ejercicios p set ajustado_por = public.staff_actual()
    from public.sesiones s
    where s.id = esta.id and p.rutina_dia_id = s.plan_id and p.ejercicio_id = este.ejercicio_id
    returning p.id into este.id;
    perform public.poner_series(este.id, plan);
  end if;

  if siempre then
    plan := public.series_planificadas(suyo);
    if public.son_iguales(plan) then
      plan := public.con_peso(plan, peso);
    elsif desde > total then
      raise check_violation using message = 'Esa serie ya la hizo', constraint = 'ya_la_hizo';
    else
      -- Si hoy lo empezó a mitad de camino, en lugar de otro, tiene menos series que en la rutina: coinciden las últimas.
      corrido := suyo.series_objetivo - total;
      plan := public.tramo(plan, 1, desde + corrido - 1)
        || public.con_peso(public.tramo(plan, desde + corrido, hasta + corrido), peso)
        || public.tramo(plan, hasta + corrido + 1, suyo.series_objetivo);
    end if;
    perform public.poner_series(suyo.id, plan);
  end if;
  return true;
end
$$;

-- Pone otro ejercicio en su lugar. Lo que ya hizo queda, y con el nuevo hace las series que le faltan.
-- El peso y la nota eran del que tenía: no pasan. Pero si vuelve al que está en su rutina, vuelve con los suyos.
-- "Siempre" lo cambia también en su rutina, y ahí van todas las series.
-- Devuelve falso si ese ejercicio ya no está en lo que tiene que hacer.
create function cambiar_ejercicio(sesion uuid, ejercicio uuid, nuevo uuid, siempre boolean) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  esta constant public.sesiones := public.para_cambiar(sesion);
  entrena constant boolean := esta.fin is null and public.sigue_en_pie(esta);
  este public.rutina_ejercicios;
  otro public.rutina_ejercicios;
  suyo public.rutina_ejercicios;
  copia uuid;
  plan jsonb;
  faltan jsonb;
  hechas integer;
  lugar integer;
  reemplaza uuid;
begin
  select p.* into este from public.rutina_ejercicios p where p.rutina_dia_id = esta.plan_id and p.ejercicio_id = cambiar_ejercicio.ejercicio;
  if not found then
    return false;
  end if;
  if not exists (select from public.ejercicios e where e.id = nuevo and (e.gimnasio_id is null or e.gimnasio_id = esta.gimnasio_id)) then
    raise foreign_key_violation using message = 'Ese ejercicio no es de este gimnasio', constraint = 'ejercicio_ajeno';
  end if;
  -- El único que puede estar es el que tenía antes, si vuelve a ese.
  if nuevo is distinct from este.en_lugar_de and exists (
    select from public.rutina_ejercicios p where p.rutina_dia_id in (esta.plan_id, esta.rutina_dia_id) and p.ejercicio_id = nuevo
  ) then
    raise check_violation using message = 'Ese ejercicio ya está en el día', constraint = 'ya_esta';
  end if;
  select count(*) into hechas from public.series h where h.sesion_id = esta.id and h.ejercicio_id = este.ejercicio_id;
  if not siempre and (not entrena or hechas >= este.series_objetivo) then
    raise check_violation using message = 'Ya hizo todas las series', constraint = 'ya_la_hizo';
  end if;
  suyo := public.en_su_rutina(esta.rutina_dia_id, nuevo);
  plan := public.series_planificadas(este);

  if entrena then
    copia := public.dia_de_hoy(esta.id); -- aunque cambie solo la rutina: lo que ya hizo hoy no se mueve
  end if;
  if entrena and hechas < este.series_objetivo then
    faltan := public.con_peso(public.tramo(plan, hechas + 1, este.series_objetivo), null);
    if suyo.series_objetivo >= jsonb_array_length(faltan) then
      faltan := public.tramo(public.series_planificadas(suyo), suyo.series_objetivo - jsonb_array_length(faltan) + 1, suyo.series_objetivo);
    end if;
    select p.* into este from public.rutina_ejercicios p where p.rutina_dia_id = copia and p.ejercicio_id = este.ejercicio_id;
    if hechas = 0 then
      delete from public.rutina_ejercicios p where p.id = este.id;
      lugar := este.orden;
    else
      perform public.poner_series(este.id, public.tramo(plan, 1, hechas));
      lugar := este.orden + 1;
    end if;

    select p.* into otro from public.rutina_ejercicios p where p.rutina_dia_id = copia and p.ejercicio_id = nuevo;
    if found then
      update public.rutina_ejercicios p set ajustado_por = null where p.id = otro.id; -- las que faltan vuelven con la carga de su rutina
      perform public.poner_series(otro.id, public.series_planificadas(otro) || faltan);
    else
      if hechas > 0 then
        update public.rutina_ejercicios p set orden = p.orden + 1 where p.rutina_dia_id = copia and p.orden >= lugar;
      end if;
      reemplaza := nullif(coalesce(este.en_lugar_de, este.ejercicio_id), nuevo);
      insert into public.rutina_ejercicios as p
        (gimnasio_id, rutina_dia_id, ejercicio_id, orden, series_objetivo, reps_min, reps_max, descanso_sugerido_seg, notas, en_lugar_de, cambiado_por)
      values (
        esta.gimnasio_id, copia, nuevo, lugar, 1, 1, 1, este.descanso_sugerido_seg, suyo.notas,
        reemplaza, case when reemplaza is not null then public.staff_actual() end
      )
      returning p.id into otro.id;
      perform public.poner_series(otro.id, faltan);
    end if;
    update public.sesiones s set ejercicio_id = nuevo where s.id = esta.id and s.ejercicio_id = este.ejercicio_id;
  end if;

  -- Si vuelve al que está en su rutina, ahí no hay nada que cambiar.
  if siempre and suyo.id is null then
    suyo := public.en_su_rutina(esta.rutina_dia_id, este.ejercicio_id);
    if suyo.id is null then
      suyo := public.en_su_rutina(esta.rutina_dia_id, este.en_lugar_de); -- hoy ya estaba cambiado
    end if;
    if suyo.id is null then
      raise check_violation using message = 'Ese ejercicio no está en su rutina', constraint = 'fuera_de_la_rutina';
    end if;
    update public.rutina_ejercicios p set ejercicio_id = nuevo, notas = null where p.id = suyo.id;
    perform public.poner_series(suyo.id, public.con_peso(public.series_planificadas(suyo), null));
  end if;
  return true;
end
$$;

-- Las de antes, que ahora miran el día que sigue de verdad.
create or replace function estar_en(sesion uuid, ejercicio uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.sesiones s set ejercicio_id = p.ejercicio_id
  from public.rutina_ejercicios p
  where s.id = sesion and p.rutina_dia_id = s.plan_id and p.ejercicio_id = ejercicio;
  if not found then
    raise foreign_key_violation using message = 'Ese ejercicio no está en el día', constraint = 'fuera_del_dia';
  end if;
end
$$;

-- Además, no guarda una serie de más: si se la sacaron para que la haga con otro ejercicio, su celular puede no saberlo todavía.
create or replace function guardar_serie(ejercicio uuid, numero integer, reps integer, peso numeric) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  sesion constant uuid := public.sesion_abierta();
begin
  if sesion is null then
    return false;
  end if;
  perform public.estar_en(sesion, ejercicio);
  if numero > 1 + (select count(*) from public.series h where h.sesion_id = sesion and h.ejercicio_id = ejercicio) then
    raise check_violation using message = 'Falta la serie anterior', constraint = 'otra_serie';
  end if;
  insert into public.series as h (gimnasio_id, sesion_id, ejercicio_id, numero, reps, peso_kg)
  select s.gimnasio_id, s.id, p.ejercicio_id, guardar_serie.numero, guardar_serie.reps, peso
  from public.sesiones s join public.rutina_ejercicios p on p.rutina_dia_id = s.plan_id
  where s.id = sesion and p.ejercicio_id = ejercicio and guardar_serie.numero <= p.series_objetivo
  on conflict do nothing;
  if exists (
    select from public.series h
    where h.sesion_id = sesion and h.ejercicio_id = ejercicio and h.numero = guardar_serie.numero
      and h.reps = guardar_serie.reps and h.peso_kg is not distinct from peso
  ) then
    return true;
  end if;
  if exists (select from public.series h where h.sesion_id = sesion and h.ejercicio_id = ejercicio and h.numero = guardar_serie.numero) then
    raise check_violation using message = 'Esa serie ya estaba, con otros datos', constraint = 'otra_serie';
  end if;
  raise foreign_key_violation using message = 'Ese ejercicio ya no tiene tantas series', constraint = 'fuera_del_dia';
end
$$;

-- Y si el entrenamiento no queda guardado, su copia del día tampoco.
create or replace function cerrar_sesion(cual uuid) returns void
language sql set search_path = ''
as $$
  update public.sesiones s set fin = (select max(h.registrada_en) from public.series h where h.sesion_id = s.id)
  where s.id = cual and s.fin is null;
  with borrada as (delete from public.sesiones s where s.id = cual and s.fin is null returning s.dia_de_hoy_id)
  delete from public.rutina_dias d using borrada where d.id = borrada.dia_de_hoy_id;
$$;

revoke execute on function series_planificadas(rutina_ejercicios), tramo(jsonb, integer, integer), con_peso(jsonb, numeric), son_iguales(jsonb),
  poner_series(uuid, jsonb), para_cambiar(uuid), dia_de_hoy(uuid), en_su_rutina(uuid, uuid),
  ajustar_carga(uuid, uuid, integer, numeric, boolean), cambiar_ejercicio(uuid, uuid, uuid, boolean) from public;
grant execute on function series_planificadas(rutina_ejercicios),
  ajustar_carga(uuid, uuid, integer, numeric, boolean), cambiar_ejercicio(uuid, uuid, uuid, boolean) to persistencia_app;
