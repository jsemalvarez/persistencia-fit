-- Corregir la rutina que el socio ya usa, planificar series distintas entre sí, y sumar ejercicios propios del gimnasio.

-- Un día que se saca al corregir se queda sin orden: no se ve más, pero sigue estando para las sesiones que se hicieron con él.
alter table rutina_dias alter column orden drop not null;

-- Deja una rutina con esos días, sea nueva o no. Los que ya tenía siguen siendo los mismos: así se sabe cuál le toca al socio.
-- No es para la app: la usan las dos funciones que siguen, que son las que miran quién la pide.
create function poner_dias(rutina uuid, dias jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  gimnasio constant uuid := public.gimnasio_actual();
  dia record;
  este uuid;
begin
  update public.rutinas r set dias_por_semana = jsonb_array_length(dias) where r.id = rutina;
  update public.rutina_dias d set orden = null where d.rutina_id = rutina and d.orden > jsonb_array_length(dias);

  for dia in select d.datos, d.orden from jsonb_array_elements(dias) with ordinality as d (datos, orden) loop
    insert into public.rutina_dias as d (gimnasio_id, rutina_id, orden, nombre)
    values (gimnasio, rutina, dia.orden, dia.datos ->> 'nombre')
    on conflict (rutina_id, orden) do update set nombre = excluded.nombre
    returning d.id into este;

    delete from public.rutina_ejercicios p where p.rutina_dia_id = este;
    insert into public.rutina_ejercicios
      (gimnasio_id, rutina_dia_id, ejercicio_id, orden, series_objetivo, reps_min, reps_max, peso_sugerido_kg, descanso_sugerido_seg, notas)
    select gimnasio, este, e."ejercicio", e.orden, e."series", e."repsMin", e."repsMax", e."peso", e."descanso", e."nota"
    from rows from (
      jsonb_to_recordset(dia.datos -> 'ejercicios') as (
        "ejercicio" uuid, "series" smallint, "repsMin" smallint, "repsMax" smallint, "peso" numeric, "descanso" smallint, "nota" text
      )
    ) with ordinality as e ("ejercicio", "series", "repsMin", "repsMax", "peso", "descanso", "nota", orden);

    insert into public.rutina_series (gimnasio_id, rutina_ejercicio_id, numero, reps_min, reps_max, peso_sugerido_kg)
    select gimnasio, p.id, s.numero, (s.datos ->> 'repsMin')::smallint, (s.datos ->> 'repsMax')::smallint, (s.datos ->> 'peso')::numeric
    from jsonb_array_elements(dia.datos -> 'ejercicios') with ordinality as e (datos, orden)
    join public.rutina_ejercicios p on p.rutina_dia_id = este and p.orden = e.orden
    cross join jsonb_array_elements(nullif(e.datos -> 'distintas', 'null')) with ordinality as s (datos, numero);
  end loop;

  if exists (
    select from public.rutina_dias d
    join public.rutina_ejercicios p on p.rutina_dia_id = d.id
    join public.ejercicios e on e.id = p.ejercicio_id
    where d.rutina_id = rutina and e.gimnasio_id <> gimnasio
  ) then
    raise foreign_key_violation using message = 'Hay un ejercicio de otro gimnasio', constraint = 'ejercicio_ajeno';
  end if;
end
$$;

-- dias: [{ nombre, ejercicios: [{ ejercicio, series, repsMin, repsMax, peso, descanso, nota, distintas }] }], en el orden en que se hacen.
-- distintas: [{ repsMin, repsMax, peso }], una por serie, solo si son distintas entre sí. Las repeticiones de afuera son el rango que las abarca.
-- La rutina que tenía queda guardada, sin usar. Vale desde hoy, por el reloj del gimnasio.
-- Devuelve la rutina nueva, o nada si en este gimnasio no está ese socio.
create or replace function cargar_rutina(socio uuid, dias jsonb) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  gimnasio constant uuid := public.gimnasio_actual();
  nueva uuid;
begin
  if not public.arma_rutinas() then
    raise insufficient_privilege using message = 'Solo un admin o un instructor del gimnasio puede cargar rutinas';
  end if;
  -- De a una por socio: si dos se cargan a la vez, la segunda espera y queda la última.
  perform from public.socios s where s.id = socio and s.gimnasio_id = gimnasio for no key update;
  if not found then
    return null;
  end if;
  update public.rutinas r set activa = false where r.socio_id = socio and r.activa;

  insert into public.rutinas as r (gimnasio_id, socio_id, dias_por_semana, desde, creada_por)
  select g.id, socio, jsonb_array_length(dias), (now() at time zone g.zona_horaria)::date, public.staff_actual()
  from public.gimnasios g where g.id = gimnasio
  returning r.id into nueva;
  perform public.poner_dias(nueva, dias);
  return nueva;
end
$$;

-- Cambia los días de la rutina que el socio usa, sin empezar otra. Devuelve si pudo: si mientras tanto le cargaron otra, no toca nada.
create function corregir_rutina(socio uuid, rutina uuid, dias jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.arma_rutinas() then
    raise insufficient_privilege using message = 'Solo un admin o un instructor del gimnasio puede corregir rutinas';
  end if;
  -- Espera su turno, igual que al cargarla.
  perform from public.socios s where s.id = socio and s.gimnasio_id = public.gimnasio_actual() for no key update;
  if not exists (
    select from public.rutinas r
    where r.id = rutina and r.socio_id = socio and r.gimnasio_id = public.gimnasio_actual() and r.activa
  ) then
    return false;
  end if;
  perform public.poner_dias(rutina, dias);
  return true;
end
$$;

revoke execute on function poner_dias(uuid, jsonb), corregir_rutina(uuid, uuid, jsonb) from public;
grant execute on function corregir_rutina(uuid, uuid, jsonb) to persistencia_app;

-- Para comparar nombres: "Triceps en polea" y "Tríceps en Polea" son el mismo ejercicio.
create function para_comparar(texto text) returns text
language sql immutable
return translate(lower(texto), 'áéíóúü', 'aeiouu');
create unique index un_ejercicio_por_nombre on ejercicios (gimnasio_id, para_comparar(nombre)) nulls not distinct;

-- Un ejercicio propio del gimnasio: lo suma o, si viene cuál, lo corrige. Los comunes no se tocan, ni se repiten.
-- Devuelve su id, o nada si no es de este gimnasio.
create function guardar_ejercicio(cual uuid, nombre text, principal text, secundarios text[]) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  gimnasio constant uuid := public.gimnasio_actual();
  guardado uuid;
begin
  if not public.arma_rutinas() then
    raise insufficient_privilege using message = 'Solo un admin o un instructor del gimnasio puede guardar ejercicios';
  end if;
  if exists (
    select from public.ejercicios e
    where e.gimnasio_id is null and public.para_comparar(e.nombre) = public.para_comparar(guardar_ejercicio.nombre)
  ) then
    raise unique_violation using message = 'Ese ejercicio ya está en el catálogo común', constraint = 'ejercicio_comun';
  end if;
  if cual is null then
    insert into public.ejercicios as e (gimnasio_id, nombre, musculo_principal, musculos_secundarios)
    values (gimnasio, guardar_ejercicio.nombre, principal, secundarios)
    returning e.id into guardado;
  else
    update public.ejercicios e
    set nombre = guardar_ejercicio.nombre, musculo_principal = principal, musculos_secundarios = secundarios
    where e.id = cual and e.gimnasio_id = gimnasio
    returning e.id into guardado;
  end if;
  return guardado;
end
$$;

revoke execute on function guardar_ejercicio(uuid, text, text, text[]) from public;
grant execute on function guardar_ejercicio(uuid, text, text, text[]) to persistencia_app;
