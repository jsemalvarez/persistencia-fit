-- Cargar la cuota de un socio, con lo que pagó. La app lo anota: no cobra.

create table pagos (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  suscripcion_id uuid not null,
  -- El día en que se cargó, por el reloj del gimnasio
  fecha date not null,
  monto numeric(12, 2) not null check (monto >= 0),
  medio text not null check (medio in ('efectivo', 'transferencia', 'tarjeta')),
  cargado_por uuid not null,
  creado_en timestamptz not null default now(),
  foreign key (suscripcion_id, gimnasio_id) references suscripciones (id, gimnasio_id),
  foreign key (cargado_por, gimnasio_id) references staff (id, gimnasio_id)
);
create index on pagos (suscripcion_id);

alter table pagos enable row level security;
grant select on pagos to persistencia_app;
create policy del_gimnasio on pagos for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));

-- Cuándo vence de verdad: los días en pausa corren la fecha.
create function vence_el(suscripcion uuid, hasta date) returns date
language sql stable
return hasta + coalesce((select sum(p.hasta - p.desde + 1)::int from suscripcion_pausas p where p.suscripcion_id = suscripcion), 0);

-- La cuota y su pago van juntos. Desde y hasta los calcula la app, según el plan.
-- Si en este gimnasio no está ese socio, no devuelve nada.
create function cargar_cuota(socio uuid, plan uuid, desde date, hasta date, precio numeric, medio text) returns uuid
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
    where s.socio_id = socio and s.cancelada_en is null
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

revoke execute on function cargar_cuota(uuid, uuid, date, date, numeric, text) from public;
grant execute on function cargar_cuota(uuid, uuid, date, date, numeric, text) to persistencia_app;
