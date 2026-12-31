-- La entrada: el equipo que lee los pases en la puerta del gimnasio, y lo que anota cuando pasa un socio.

-- Una tablet o una compu que el admin deja para una sola cosa. No es de nadie: por eso no usa la sesión de una persona.
create table dispositivos (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null references gimnasios (id),
  tipo text not null check (tipo in ('entrada')),
  -- Un resumen de la clave que queda en el navegador de ese equipo. La clave no se guarda en ningún otro lado.
  clave text not null unique,
  autorizado_por uuid not null,
  creado_en timestamptz not null default now(),
  -- Vacío mientras sirve. No se borra, porque los ingresos dicen cuál los leyó.
  quitado_en timestamptz,
  unique (id, gimnasio_id),
  foreign key (autorizado_por, gimnasio_id) references staff (id, gimnasio_id)
);
create index on dispositivos (gimnasio_id);

alter table dispositivos enable row level security;
grant select on dispositivos to persistencia_app;
create policy del_gimnasio on dispositivos for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));

-- Quién lo leyó. Vacío: es de antes de que hubiera entrada.
alter table ingresos
  add column dispositivo_id uuid,
  add foreign key (dispositivo_id, gimnasio_id) references dispositivos (id, gimnasio_id);

create function autorizar_entrada(clave text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nuevo uuid;
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede autorizar una entrada';
  end if;
  insert into public.dispositivos as d (gimnasio_id, tipo, clave, autorizado_por)
  values (public.gimnasio_actual(), 'entrada', autorizar_entrada.clave, public.staff_actual())
  returning d.id into nuevo;
  return nuevo;
end
$$;

-- Deja de servir al instante. Devuelve si lo encontró.
create function quitar_dispositivo(cual uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede quitar una entrada';
  end if;
  update public.dispositivos d set quitado_en = now()
  where d.id = cual and d.gimnasio_id = public.gimnasio_actual() and d.quitado_en is null;
  return found;
end
$$;

-- El equipo que está usando la app, si no es una persona. Lo indica la app en cada pedido.
create function dispositivo_actual() returns uuid
language sql stable
return nullif(current_setting('app.dispositivo_id', true), '')::uuid;

create function es_la_entrada() returns boolean
language sql stable
return exists (
  select from dispositivos
  where id = dispositivo_actual() and gimnasio_id = gimnasio_actual() and tipo = 'entrada' and quitado_en is null
);

-- Anota que entró un socio. Si ya había entrado hace menos de dos horas, es la misma visita: devuelve esa y no agrega otra.
-- Si en este gimnasio no está ese socio, no devuelve nada.
create function registrar_ingreso(socio uuid, out ingreso uuid, out entro timestamptz, out nuevo boolean)
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_la_entrada() then
    raise insufficient_privilege using message = 'Solo la entrada del gimnasio puede anotar un ingreso';
  end if;
  -- De a uno por socio: si no, dos lecturas a la vez anotan dos.
  perform from public.socios s where s.id = socio and s.gimnasio_id = public.gimnasio_actual() for no key update;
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

revoke execute on function autorizar_entrada(text), quitar_dispositivo(uuid), registrar_ingreso(uuid) from public;
grant execute on function autorizar_entrada(text), quitar_dispositivo(uuid), registrar_ingreso(uuid) to persistencia_app;
