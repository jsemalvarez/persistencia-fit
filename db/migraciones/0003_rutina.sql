-- La rutina del socio: sus días, los ejercicios de cada día y lo planificado para cada serie.
-- Por ahora la app solo las lee. Los permisos para escribir llegan con las vistas del instructor.

-- La lista es fija porque cada músculo tiene que existir en la figura.
create function musculos() returns text[]
language sql immutable
return array[
  'pecho', 'hombros', 'biceps', 'triceps', 'antebrazos', 'abdominales', 'oblicuos', 'trapecio', 'espalda',
  'lumbares', 'gluteos', 'aductores', 'cuadriceps', 'isquiotibiales', 'gemelos', 'tibiales'
];

create table ejercicios (
  id uuid primary key default gen_random_uuid(),
  -- Vacío: es del catálogo común y lo ven todos los gimnasios.
  gimnasio_id uuid references gimnasios (id),
  nombre text not null check (nombre <> ''),
  musculo_principal text not null check (musculo_principal = any (musculos())),
  musculos_secundarios text[] not null default '{}'
    check (musculos_secundarios <@ musculos() and musculo_principal <> all (musculos_secundarios)),
  creado_en timestamptz not null default now(),
  unique nulls not distinct (gimnasio_id, nombre)
);

-- Las tablas que siguen apuntan a la de arriba con su gimnasio incluido: así no se mezclan datos de dos gimnasios.
alter table socios add unique (id, gimnasio_id);

create table rutinas (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null references gimnasios (id),
  socio_id uuid not null,
  dias_por_semana smallint not null check (dias_por_semana between 1 and 7),
  desde date not null,
  -- Hasta cuándo la pensó el instructor. Puede faltar.
  hasta date check (hasta >= desde),
  -- La que usa hoy. Las anteriores quedan guardadas.
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, gimnasio_id),
  foreign key (socio_id, gimnasio_id) references socios (id, gimnasio_id)
);
create index on rutinas (socio_id);
create unique index una_activa_por_socio on rutinas (socio_id) where activa;

create table rutina_dias (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  rutina_id uuid not null,
  orden smallint not null check (orden > 0),
  nombre text not null check (nombre <> ''),
  unique (rutina_id, orden),
  unique (id, gimnasio_id),
  foreign key (rutina_id, gimnasio_id) references rutinas (id, gimnasio_id) on delete cascade
);

create table rutina_ejercicios (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  rutina_dia_id uuid not null,
  ejercicio_id uuid not null references ejercicios (id),
  orden smallint not null check (orden > 0),
  series_objetivo smallint not null check (series_objetivo > 0),
  -- Si las series son distintas entre sí, acá va el rango que las abarca y el detalle está en rutina_series.
  reps_min smallint not null check (reps_min > 0),
  reps_max smallint not null check (reps_max >= reps_min),
  -- Puede faltar: hay ejercicios sin peso, y a veces lo elige el socio.
  peso_sugerido_kg numeric(5, 2) check (peso_sugerido_kg > 0),
  descanso_sugerido_seg smallint check (descanso_sugerido_seg > 0),
  notas text check (notas <> ''),
  unique (rutina_dia_id, orden),
  unique (id, gimnasio_id),
  foreign key (rutina_dia_id, gimnasio_id) references rutina_dias (id, gimnasio_id) on delete cascade
);
create index on rutina_ejercicios (ejercicio_id);

-- Tiene filas solo si las series son distintas entre sí, por ejemplo en una pirámide: una por cada serie.
create table rutina_series (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null,
  rutina_ejercicio_id uuid not null,
  numero smallint not null check (numero > 0),
  reps_min smallint not null check (reps_min > 0),
  reps_max smallint not null check (reps_max >= reps_min),
  peso_sugerido_kg numeric(5, 2) check (peso_sugerido_kg > 0),
  unique (rutina_ejercicio_id, numero),
  foreign key (rutina_ejercicio_id, gimnasio_id) references rutina_ejercicios (id, gimnasio_id) on delete cascade
);

alter table ejercicios enable row level security;
alter table rutinas enable row level security;
alter table rutina_dias enable row level security;
alter table rutina_ejercicios enable row level security;
alter table rutina_series enable row level security;

grant select on ejercicios, rutinas, rutina_dias, rutina_ejercicios, rutina_series to persistencia_app;
create policy comunes_y_del_gimnasio on ejercicios for select to persistencia_app
  using (gimnasio_id is null or gimnasio_id = (select gimnasio_actual()));
create policy del_gimnasio on rutinas for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
create policy del_gimnasio on rutina_dias for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
create policy del_gimnasio on rutina_ejercicios for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
create policy del_gimnasio on rutina_series for select to persistencia_app using (gimnasio_id = (select gimnasio_actual()));
