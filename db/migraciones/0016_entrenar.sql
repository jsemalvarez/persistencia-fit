-- El socio entrena: "Empezar" abre una sesión y cada serie se guarda en el momento en que la marca.
-- La app sigue sin escribir en las tablas: todo pasa por estas funciones, que miran qué socio lo pide.

alter table sesiones add unique (id, gimnasio_id);
create unique index una_abierta_por_socio on sesiones (socio_id) where fin is null;

-- En un día, cada ejercicio va una sola vez: así se sabe de cuál es cada serie, aunque en el medio corrijan la rutina.
alter table rutina_ejercicios add unique (rutina_dia_id, ejercicio_id);

-- Solo lo que hizo de verdad. Lo planificado queda en la rutina.
create table series (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  sesion_id uuid not null,
  ejercicio_id uuid not null references ejercicios (id),
  numero smallint not null check (numero between 1 and 20),
  reps smallint not null check (reps > 0),
  -- Vacío: la hizo sin peso.
  peso_kg numeric(5, 2) check (peso_kg > 0),
  registrada_en timestamptz not null default now(),
  unique (sesion_id, ejercicio_id, numero),
  foreign key (sesion_id, gimnasio_id) references sesiones (id, gimnasio_id) on delete cascade
);
create index on series (ejercicio_id);

alter table series enable row level security;
grant select on series to persistencia_app;
create policy del_gimnasio on series for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));

-- El socio que hace el pedido. Lo indica el servidor, después de mirar con quién entró.
create function socio_actual() returns uuid
language sql stable
return nullif(current_setting('app.socio_id', true), '')::uuid;

-- Termina con la última serie. Si no hizo ninguna, no fue un entrenamiento y no queda nada.
-- No es para la app: la usan las funciones que siguen.
create function cerrar_sesion(cual uuid) returns void
language sql set search_path = ''
as $$
  update public.sesiones s set fin = (select max(h.registrada_en) from public.series h where h.sesion_id = s.id)
  where s.id = cual and s.fin is null;
  delete from public.sesiones s where s.id = cual and s.fin is null;
$$;

-- La sesión que el socio tiene abierta, o nada. Si se la olvidó hace más de cuatro horas, la cierra acá.
-- Lo mismo si ese día ya no está en la rutina que usa: no tendría cómo seguirla.
create function sesion_abierta() returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  abierta public.sesiones;
begin
  select s.* into abierta from public.sesiones s
  where s.socio_id = public.socio_actual() and s.gimnasio_id = public.gimnasio_actual() and s.fin is null
  for no key update;
  if not found then
    return null;
  end if;
  if exists (
    select from public.rutina_dias d join public.rutinas r on r.id = d.rutina_id
    where d.id = abierta.rutina_dia_id and d.orden is not null and r.activa
  ) and now() - interval '4 hours' < greatest(
    abierta.inicio,
    (select max(h.registrada_en) from public.series h where h.sesion_id = abierta.id)
  ) then
    return abierta.id;
  end if;
  perform public.cerrar_sesion(abierta.id);
  return null;
end
$$;

-- Abre un entrenamiento con un día de la rutina que usa. Si ya tenía uno abierto, sigue con ese.
-- Devuelve la sesión, o nada si ese día no es suyo o no tiene ejercicios.
create function empezar_entrenamiento(dia uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  gimnasio constant uuid := public.gimnasio_actual();
  socio constant uuid := public.socio_actual();
  sesion uuid;
begin
  -- De a uno por socio: si toca dos veces seguidas, el segundo pedido encuentra lo que abrió el primero.
  perform from public.socios s where s.id = socio and s.gimnasio_id = gimnasio for no key update;
  if not exists (
    select from public.rutina_dias d
    join public.rutinas r on r.id = d.rutina_id
    join public.rutina_ejercicios p on p.rutina_dia_id = d.id
    where d.id = dia and d.orden is not null and r.activa and r.socio_id = socio and r.gimnasio_id = gimnasio
  ) then
    return null;
  end if;
  sesion := public.sesion_abierta();
  if sesion is null then
    insert into public.sesiones as s (gimnasio_id, socio_id, rutina_dia_id) values (gimnasio, socio, dia) returning s.id into sesion;
  end if;
  return sesion;
end
$$;

-- Guarda una serie del entrenamiento abierto. Devuelve si pudo: si no hay ninguno abierto, no guarda nada.
-- Repetir el mismo pedido no la duplica, y una que ya estaba no se pisa con otros datos.
create function guardar_serie(ejercicio uuid, numero integer, reps integer, peso numeric) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  sesion constant uuid := public.sesion_abierta();
begin
  if sesion is null then
    return false;
  end if;
  if not exists (
    select from public.sesiones s join public.rutina_ejercicios p on p.rutina_dia_id = s.rutina_dia_id
    where s.id = sesion and p.ejercicio_id = ejercicio
  ) then
    raise foreign_key_violation using message = 'Ese ejercicio no está en el día', constraint = 'fuera_del_dia';
  end if;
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

-- Saca la última serie de un ejercicio, si la marcó sin querer. Devuelve si pudo: si esa no es la última, no la saca.
create function deshacer_serie(ejercicio uuid, numero integer) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  sesion constant uuid := public.sesion_abierta();
begin
  delete from public.series h
  where h.sesion_id = sesion and h.ejercicio_id = ejercicio and h.numero = deshacer_serie.numero
    and not exists (
      select from public.series otra
      where otra.sesion_id = sesion and otra.ejercicio_id = ejercicio and otra.numero > deshacer_serie.numero
    );
  return found;
end
$$;

-- Cierra el entrenamiento abierto. Si no hay ninguno, no hace nada.
create function terminar_entrenamiento() returns void
language sql security definer set search_path = ''
as $$
  select public.cerrar_sesion(public.sesion_abierta());
$$;

revoke execute on function cerrar_sesion(uuid), sesion_abierta(), empezar_entrenamiento(uuid),
  guardar_serie(uuid, integer, integer, numeric), deshacer_serie(uuid, integer), terminar_entrenamiento() from public;
grant execute on function sesion_abierta(), empezar_entrenamiento(uuid),
  guardar_serie(uuid, integer, integer, numeric), deshacer_serie(uuid, integer), terminar_entrenamiento() to persistencia_app;
