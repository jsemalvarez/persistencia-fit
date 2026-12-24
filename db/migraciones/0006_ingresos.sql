-- Cada vez que un socio hace el check-in. Es lo que cuenta como asistencia, no los entrenamientos.
-- Por ahora la app solo los lee: crearlos llega con el QR, junto con las columnas que falten.
create table ingresos (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  socio_id uuid not null,
  entro_en timestamptz not null default now(),
  foreign key (socio_id, gimnasio_id) references socios (id, gimnasio_id)
);
create index on ingresos (socio_id, entro_en);

alter table ingresos enable row level security;
grant select on ingresos to persistencia_app;
create policy del_gimnasio on ingresos for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
