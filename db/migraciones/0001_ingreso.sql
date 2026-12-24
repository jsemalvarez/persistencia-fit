-- Lo que necesita el ingreso del socio: el gimnasio, el socio y su sesión.

-- La app entra con este rol. No es dueño de las tablas, así que siempre le aplican los permisos de abajo.
-- La contraseña no va acá: la pone db/migrar.mjs desde el .env.
do $$
begin
  if not exists (select from pg_roles where rolname = 'persistencia_app') then
    create role persistencia_app nologin;
  end if;
end
$$;

grant usage on schema public to persistencia_app;

create table gimnasios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (nombre <> ''),
  -- La parte de la dirección que identifica al gimnasio: vertice.loquesea.com
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  zona_horaria text not null default 'America/Argentina/Buenos_Aires',
  creado_en timestamptz not null default now()
);

-- Las cuatro tablas de usuario_* y usuarios son de Better Auth: los nombres de las columnas son los suyos.
-- No llevan gimnasio_id porque una misma persona puede ser socia de más de un gimnasio.
create table usuarios (
  id uuid primary key default gen_random_uuid(),
  "name" text not null,
  "email" text not null unique,
  "emailVerified" boolean not null,
  "image" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table usuario_sesiones (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references usuarios (id) on delete cascade,
  "token" text not null unique,
  "expiresAt" timestamptz not null,
  "ipAddress" text,
  "userAgent" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null
);
create index on usuario_sesiones ("userId");

create table usuario_cuentas (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references usuarios (id) on delete cascade,
  "accountId" text not null,
  "providerId" text not null,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null
);
create index on usuario_cuentas ("userId");

-- Los códigos de 6 números, con su vencimiento
create table usuario_codigos (
  id uuid primary key default gen_random_uuid(),
  "identifier" text not null,
  "value" text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index on usuario_codigos ("identifier");

-- Solo las columnas que usa el ingreso. Las demás se suman con la pantalla que las necesite.
create table socios (
  id uuid primary key default gen_random_uuid(),
  gimnasio_id uuid not null references gimnasios (id),
  nombre text not null check (nombre <> ''),
  apellido text not null check (apellido <> ''),
  -- Puede faltar: hay socios sin correo, que todavía no pueden entrar a la app.
  email text check (email = lower(trim(email)) and email like '%_@_%'),
  fecha_alta date not null,
  color text not null default 'azul'
    check (color in ('azul', 'verde', 'amarillo', 'naranja', 'rojo', 'violeta')),
  -- Vacío hasta la primera vez que entra
  usuario_id uuid references usuarios (id) on delete set null,
  creado_en timestamptz not null default now(),
  unique (gimnasio_id, email),
  unique (gimnasio_id, usuario_id)
);
create index on socios (usuario_id);

-- Permisos. Una tabla sin política no deja ver nada.
alter table gimnasios enable row level security;
alter table usuarios enable row level security;
alter table usuario_sesiones enable row level security;
alter table usuario_cuentas enable row level security;
alter table usuario_codigos enable row level security;
alter table socios enable row level security;

grant select on gimnasios to persistencia_app;
create policy app_lee on gimnasios for select to persistencia_app using (true);

grant select, insert, update, delete on usuarios, usuario_sesiones, usuario_cuentas, usuario_codigos to persistencia_app;
create policy app on usuarios to persistencia_app using (true) with check (true);
create policy app on usuario_sesiones to persistencia_app using (true) with check (true);
create policy app on usuario_cuentas to persistencia_app using (true) with check (true);
create policy app on usuario_codigos to persistencia_app using (true) with check (true);

-- El gimnasio en el que está trabajando la app. Si nadie lo indicó, no hay ninguno.
create function gimnasio_actual() returns uuid
language sql stable
return nullif(current_setting('app.gimnasio_id', true), '')::uuid;

-- La app ve solo los socios del gimnasio actual, y en el ingreso solo completa usuario_id.
grant select, update (usuario_id) on socios to persistencia_app;
create policy del_gimnasio on socios to persistencia_app
  using (gimnasio_id = (select gimnasio_actual()))
  with check (gimnasio_id = (select gimnasio_actual()));
