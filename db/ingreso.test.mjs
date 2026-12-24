// Prueba las tablas del ingreso contra la base local. Todo lo que escribe se deshace al terminar.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import pg from 'pg';
import { conectarComoAdmin, esLocal } from './conexion.mjs';

if (!esLocal(process.env.DATABASE_URL_ADMIN ?? '')) throw new Error('Las pruebas corren solo en la base de esta máquina.');

const SIN_PERMISO = '42501';
const REPETIDO = '23505';
const NO_CUMPLE = '23514';

let db;
let vertice;
let otro;

before(async () => {
  db = await conectarComoAdmin();
});
after(() => db.end());

beforeEach(async () => {
  await db.query('begin');
  const gimnasios = await db.query(
    `insert into gimnasios (nombre, slug) values ('Prueba A', 'prueba-a'), ('Prueba B', 'prueba-b') returning id`,
  );
  [vertice, otro] = gimnasios.rows.map((fila) => fila.id);
  await agregarSocio(vertice, 'ana@example.com');
  await agregarSocio(otro, 'beto@example.com');
});
afterEach(() => db.query('rollback'));

function agregarSocio(gimnasio, email) {
  return db.query(
    `insert into socios (gimnasio_id, nombre, apellido, email, fecha_alta) values ($1, 'Prueba', 'Prueba', $2, '2026-01-01')`,
    [gimnasio, email],
  );
}

/** Desde acá, los permisos son los de la app, parada en ese gimnasio. */
async function comoLaApp(gimnasio) {
  await db.query('set local role persistencia_app');
  if (gimnasio) await db.query(`select set_config('app.gimnasio_id', $1, true)`, [gimnasio]);
}

const correos = async () => (await db.query('select email from socios order by email')).rows.map((fila) => fila.email);

test('la app ve los socios de su gimnasio y de ningún otro', async () => {
  await comoLaApp(vertice);
  assert.deepEqual(await correos(), ['ana@example.com']);
});

test('sin gimnasio indicado, la app no ve ningún socio', async () => {
  await comoLaApp();
  assert.deepEqual(await correos(), []);
});

test('la app completa usuario_id en su gimnasio, y no en otro', async () => {
  await comoLaApp(vertice);
  const { rows } = await db.query(
    `insert into usuarios ("name", "email", "emailVerified") values ('Ana', 'ana@example.com', true) returning id`,
  );
  const enlazar = (email) => db.query('update socios set usuario_id = $1 where email = $2', [rows[0].id, email]);
  assert.equal((await enlazar('ana@example.com')).rowCount, 1);
  assert.equal((await enlazar('beto@example.com')).rowCount, 0);
});

for (const [que, sql] of [
  ['cambiar el correo de un socio', `update socios set email = 'otro@example.com'`],
  ['pasar un socio a otro gimnasio', `update socios set gimnasio_id = gen_random_uuid()`],
  ['borrar socios', 'delete from socios'],
  ['dar de alta socios', `insert into socios (gimnasio_id, nombre, apellido, fecha_alta) values (gimnasio_actual(), 'X', 'X', now())`],
  ['cambiar un gimnasio', `update gimnasios set nombre = 'X'`],
  ['leer las migraciones', 'select * from migraciones'],
]) {
  test(`la app no puede ${que}`, async () => {
    await comoLaApp(vertice);
    await assert.rejects(db.query(sql), { code: SIN_PERMISO });
  });
}

test('un correo no se repite en el mismo gimnasio', async () => {
  await assert.rejects(agregarSocio(vertice, 'ana@example.com'), { code: REPETIDO });
});

test('la misma persona puede ser socia de dos gimnasios', async () => {
  await agregarSocio(otro, 'ana@example.com');
});

test('puede haber varios socios sin correo', async () => {
  await agregarSocio(vertice, null);
  await agregarSocio(vertice, null);
});

for (const email of ['Ana@Example.com', ' ana2@example.com', 'sin-arroba', '']) {
  test(`no se guarda el correo "${email}"`, async () => {
    await assert.rejects(agregarSocio(vertice, email), { code: NO_CUMPLE });
  });
}

test('al borrar un usuario se van sus sesiones y el socio queda', async () => {
  const { rows } = await db.query(
    `insert into usuarios ("name", "email", "emailVerified") values ('Ana', 'ana@example.com', true) returning id`,
  );
  const id = rows[0].id;
  await db.query('update socios set usuario_id = $1 where email = $2', [id, 'ana@example.com']);
  await db.query(
    `insert into usuario_sesiones ("userId", "token", "expiresAt", "updatedAt") values ($1, 'prueba', now(), now())`,
    [id],
  );
  await db.query('delete from usuarios where id = $1', [id]);
  assert.equal((await db.query('select 1 from usuario_sesiones where "userId" = $1', [id])).rowCount, 0);
  const socio = await db.query('select usuario_id from socios where gimnasio_id = $1', [vertice]);
  assert.deepEqual(socio.rows, [{ usuario_id: null }]);
});

test('todas las tablas tienen los permisos por fila activados', async () => {
  const { rows } = await db.query(
    `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  );
  assert.deepEqual(rows, []);
});

test('la app entra con su propia conexión, sin ser dueña ni administradora', async () => {
  const app = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await app.connect();
  try {
    const { rows } = await app.query(
      `select current_user as rol, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb from pg_roles where rolname = current_user`,
    );
    assert.deepEqual(rows, [
      { rol: 'persistencia_app', rolsuper: false, rolbypassrls: false, rolcreaterole: false, rolcreatedb: false },
    ]);
    assert.equal((await app.query('select 1 from socios')).rowCount, 0);
    await assert.rejects(app.query('create table intrusa (id int)'), { code: SIN_PERMISO });
  } finally {
    await app.end();
  }
});
