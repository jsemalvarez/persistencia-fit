-- Dar de baja a un socio. No se borra nada: queda guardado todo lo suyo, pero para el gimnasio y para la app ya no está.

-- Vacíos: sigue de alta.
alter table socios
  add column baja_en timestamptz,
  add column baja_por uuid,
  add foreign key (baja_por, gimnasio_id) references staff (id, gimnasio_id),
  add check ((baja_en is null) = (baja_por is null));

-- Devuelve si en este gimnasio está ese socio. Si ya estaba dado de baja, queda como estaba: quién y cuándo fue la primera vez.
create function dar_de_baja(socio uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede dar de baja a un socio';
  end if;
  update public.socios s set baja_en = coalesce(s.baja_en, now()), baja_por = coalesce(s.baja_por, public.staff_actual())
  where s.id = socio and s.gimnasio_id = public.gimnasio_actual();
  return found;
end
$$;

revoke execute on function dar_de_baja(uuid) from public;
grant execute on function dar_de_baja(uuid) to persistencia_app;

-- A un socio dado de baja no se le carga nada nuevo, venga de donde venga. Lo que ya tenía sí se puede corregir.
create function que_siga_de_alta() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if exists (select from public.socios s where s.id = new.socio_id and s.baja_en is not null) then
    raise check_violation using message = 'Ese socio está dado de baja', constraint = 'dado_de_baja';
  end if;
  return new;
end
$$;
revoke execute on function que_siga_de_alta() from public;

create trigger que_siga_de_alta before insert on rutinas for each row execute function que_siga_de_alta();
create trigger que_siga_de_alta before insert on sesiones for each row execute function que_siga_de_alta();
create trigger que_siga_de_alta before insert on ingresos for each row execute function que_siga_de_alta();
create trigger que_siga_de_alta before insert on suscripciones for each row execute function que_siga_de_alta();

-- La de siempre, sin los dados de baja: su pase no sirve, tampoco si ya había entrado hace un rato.
create or replace function registrar_ingreso(socio uuid, out ingreso uuid, out entro timestamptz, out nuevo boolean)
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_la_entrada() then
    raise insufficient_privilege using message = 'Solo la entrada del gimnasio puede anotar un ingreso';
  end if;
  -- De a uno por socio: si no, dos lecturas a la vez anotan dos.
  perform from public.socios s
  where s.id = socio and s.gimnasio_id = public.gimnasio_actual() and s.baja_en is null
  for no key update;
  if not found then
    return;
  end if;
  select i.id, i.entro_en into ingreso, entro
  from public.ingresos i
  where i.socio_id = socio and i.entro_en > now() - interval '2 hours'
  order by i.entro_en desc limit 1;
  nuevo := not found;
  if nuevo then
    insert into public.ingresos as i (gimnasio_id, socio_id, dispositivo_id)
    values (public.gimnasio_actual(), socio, public.dispositivo_actual())
    returning i.id, i.entro_en into ingreso, entro;
  end if;
end
$$;

-- La de siempre: los dados de baja no cuentan.
create or replace function socios_por_gimnasio() returns table (gimnasio_id uuid, cantidad int)
language sql stable security definer set search_path = ''
as $$
  select s.gimnasio_id, count(*)::int
  from public.socios s
  where s.baja_en is null and exists (select from public.super_admins a where a.id = public.super_admin_actual())
  group by s.gimnasio_id
$$;
