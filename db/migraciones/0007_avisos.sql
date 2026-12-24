-- Lo que el gimnasio les avisa a todos sus socios.
-- Por ahora la app solo los lee: cargarlos llega con recepción, junto con quién cargó cada uno.
create table avisos (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null references gimnasios (id),
  texto text not null check (trim(texto) <> ''),
  -- El primer y el último día que se ve. Sin "hasta", queda hasta que haya uno más nuevo.
  desde date not null,
  hasta date check (hasta >= desde),
  creado_en timestamptz not null default now()
);
create index on avisos (gimnasio_id, desde);

alter table avisos enable row level security;
grant select on avisos to persistencia_app;
create policy del_gimnasio on avisos for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
