-- Cada entrenamiento del socio. Por ahora sirve para saber qué día de la rutina le toca.
-- La app solo las lee: crearlas llega con "Empezar", junto con las columnas que falten.
create table sesiones (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  socio_id uuid not null,
  -- Vacío: fue una sesión libre. Una rutina con la que ya se entrenó no se puede borrar.
  rutina_dia_id uuid,
  inicio timestamptz not null default now(),
  -- Vacío mientras está entrenando
  fin timestamptz check (fin >= inicio),
  foreign key (socio_id, gimnasio_id) references socios (id, gimnasio_id),
  foreign key (rutina_dia_id, gimnasio_id) references rutina_dias (id, gimnasio_id)
);
create index on sesiones (socio_id, inicio desc);
create index on sesiones (rutina_dia_id);

alter table sesiones enable row level security;
grant select on sesiones to persistencia_app;
create policy del_gimnasio on sesiones for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
