-- Los admins y los instructores cargan la rutina de un socio. Igual que con lo demás, la app no puede hacerlo por otro camino.

-- Quién la armó. Vacío en las que se cargaron antes de que hubiera equipo.
alter table staff add unique (id, gimnasio_id);
alter table rutinas
  add column creada_por uuid,
  add foreign key (creada_por, gimnasio_id) references staff (id, gimnasio_id);

create function arma_rutinas() returns boolean
language sql stable
return exists (
  select from staff where id = staff_actual() and gimnasio_id = gimnasio_actual() and rol in ('admin', 'instructor')
);

-- dias: [{ nombre, ejercicios: [{ ejercicio, series, repsMin, repsMax, peso, descanso, nota }] }], en el orden en que se hacen.
-- La rutina que tenía queda guardada, sin usar. Vale desde hoy, por el reloj del gimnasio.
-- Devuelve la rutina nueva, o nada si en este gimnasio no está ese socio.
create function cargar_rutina(socio uuid, dias jsonb) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  gimnasio constant uuid := public.gimnasio_actual();
  nueva uuid;
  nuevo_dia uuid;
  dia record;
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

  for dia in select d.datos, d.orden from jsonb_array_elements(dias) with ordinality as d (datos, orden) loop
    insert into public.rutina_dias as d (gimnasio_id, rutina_id, orden, nombre)
    values (gimnasio, nueva, dia.orden, dia.datos ->> 'nombre')
    returning d.id into nuevo_dia;

    insert into public.rutina_ejercicios
      (gimnasio_id, rutina_dia_id, ejercicio_id, orden, series_objetivo, reps_min, reps_max, peso_sugerido_kg, descanso_sugerido_seg, notas)
    select gimnasio, nuevo_dia, e."ejercicio", e.orden, e."series", e."repsMin", e."repsMax", e."peso", e."descanso", e."nota"
    from rows from (
      jsonb_to_recordset(dia.datos -> 'ejercicios') as (
        "ejercicio" uuid, "series" smallint, "repsMin" smallint, "repsMax" smallint, "peso" numeric, "descanso" smallint, "nota" text
      )
    ) with ordinality as e ("ejercicio", "series", "repsMin", "repsMax", "peso", "descanso", "nota", orden);
  end loop;

  if exists (
    select from public.rutina_dias d
    join public.rutina_ejercicios p on p.rutina_dia_id = d.id
    join public.ejercicios e on e.id = p.ejercicio_id
    where d.rutina_id = nueva and e.gimnasio_id <> gimnasio
  ) then
    raise foreign_key_violation using message = 'Hay un ejercicio de otro gimnasio', constraint = 'ejercicio_ajeno';
  end if;
  return nueva;
end
$$;

revoke execute on function cargar_rutina(uuid, jsonb) from public;
grant execute on function cargar_rutina(uuid, jsonb) to persistencia_app;
