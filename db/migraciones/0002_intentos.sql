-- Cuántas veces se pidió un código, para frenar a quien pide de más o prueba correos al azar.
create table intentos (
  id bigint generated always as identity primary key,
  -- Un resumen cifrado: acá no queda escrito ningún correo ni ninguna dirección de internet.
  clave text not null,
  en timestamptz not null default now()
);
create index on intentos (clave, en);
create index on intentos (en);

alter table intentos enable row level security;
grant select, insert, delete on intentos to persistencia_app;
create policy app on intentos to persistencia_app using (true) with check (true);
