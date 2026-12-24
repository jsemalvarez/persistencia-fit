-- La cuota del socio. El estado no se guarda: se calcula con estas fechas cada vez que se mira.
-- Por ahora la app solo las lee. Los pagos y los permisos para escribir llegan con recepción.

-- Para que la base rechace dos pausas encimadas (ver suscripcion_pausas)
create extension if not exists btree_gist;

-- Con cuántos días de anticipación la cuota pasa a "por vencer"
alter table gimnasios add dias_aviso_vencimiento smallint not null default 7 check (dias_aviso_vencimiento >= 0);

create table planes (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null references gimnasios (id),
  nombre text not null check (nombre <> ''),
  precio numeric(12, 2) not null check (precio >= 0),
  vencimiento text not null check (vencimiento in ('mes_desde_alta', 'fin_de_mes')),
  -- Uno que ya no se vende queda guardado, porque hay socios que lo tuvieron.
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (gimnasio_id, nombre),
  unique (id, gimnasio_id)
);

-- Cada renovación es una fila nueva.
create table suscripciones (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  socio_id uuid not null,
  plan_id uuid not null,
  desde date not null,
  -- El último día que cubre, sin contar las pausas: esos días se suman al calcular cuándo vence.
  hasta date not null check (hasta >= desde),
  -- Copiado del plan, para que un aumento no cambie lo ya cobrado
  precio numeric(12, 2) not null check (precio >= 0),
  cancelada_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (id, gimnasio_id),
  foreign key (socio_id, gimnasio_id) references socios (id, gimnasio_id),
  foreign key (plan_id, gimnasio_id) references planes (id, gimnasio_id)
);
create index on suscripciones (socio_id, desde);
create index on suscripciones (plan_id);

create table suscripcion_pausas (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  suscripcion_id uuid not null,
  desde date not null,
  -- El último día en pausa. Vacío mientras sigue pausada.
  hasta date check (hasta >= desde),
  foreign key (suscripcion_id, gimnasio_id) references suscripciones (id, gimnasio_id) on delete cascade,
  -- Dos pausas encimadas sumarían dos veces los mismos días.
  constraint sin_encimarse exclude using gist (suscripcion_id with =, daterange(desde, hasta, '[]') with &&)
);

alter table planes enable row level security;
alter table suscripciones enable row level security;
alter table suscripcion_pausas enable row level security;

grant select on planes, suscripciones, suscripcion_pausas to persistencia_app;
create policy del_gimnasio on planes for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
create policy del_gimnasio on suscripciones for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
create policy del_gimnasio on suscripcion_pausas for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
