-- El descanso entre series, y "Lo hago después" para seguir con otro ejercicio del día.

-- Cuánto descansó después de esa serie, si avisó que ya estaba. Vacío: sigue descansando, o arrancó la siguiente sin avisar.
alter table series add descanso_seg smallint check (descanso_seg >= 0);

-- En qué ejercicio está: el de la última serie que marcó, o al que pasó con "Lo hago después".
alter table sesiones add ejercicio_id uuid references ejercicios (id);
create index on sesiones (ejercicio_id);

-- Anota en qué ejercicio está. Si no es de ese día, lo rechaza.
-- No es para la app: la usan las funciones que siguen.
create function estar_en(sesion uuid, ejercicio uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.sesiones s set ejercicio_id = p.ejercicio_id
  from public.rutina_ejercicios p
  where s.id = sesion and p.rutina_dia_id = s.rutina_dia_id and p.ejercicio_id = ejercicio;
  if not found then
    raise foreign_key_violation using message = 'Ese ejercicio no está en el día', constraint = 'fuera_del_dia';
  end if;
end
$$;

-- La misma de antes, y ahora también anota en qué ejercicio está.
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
  values (public.gimnasio_actual(), sesion, ejercicio, guardar_serie.numero, guardar_serie.reps, peso)
  on conflict do nothing;
  if not exists (
    select from public.series h
    where h.sesion_id = sesion and h.ejercicio_id = ejercicio and h.numero = guardar_serie.numero
      and h.reps = guardar_serie.reps and h.peso_kg is not distinct from peso
  ) then
    raise check_violation using message = 'Esa serie ya estaba, con otros datos', constraint = 'otra_serie';
  end if;
  return true;
end
$$;

-- Deja lo que estaba haciendo para después y pasa a otro ejercicio del día. Devuelve si pudo: si no está entrenando, no hace nada.
create function pasar_a_ejercicio(ejercicio uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  sesion constant uuid := public.sesion_abierta();
begin
  if sesion is null then
    return false;
  end if;
  perform public.estar_en(sesion, ejercicio);
  return true;
end
$$;

-- Avisa que ya descansó de esa serie. Avisar dos veces no cambia nada: vale la primera.
create function terminar_descanso(ejercicio uuid, numero integer) returns void
language sql security definer set search_path = ''
as $$
  update public.series h set descanso_seg = extract(epoch from now() - h.registrada_en)
  where h.sesion_id = (select public.sesion_abierta()) and h.ejercicio_id = $1 and h.numero = $2 and h.descanso_seg is null;
$$;

revoke execute on function estar_en(uuid, uuid), pasar_a_ejercicio(uuid), terminar_descanso(uuid, integer) from public;
grant execute on function pasar_a_ejercicio(uuid), terminar_descanso(uuid, integer) to persistencia_app;
