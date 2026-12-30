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
  ['agregar un gimnasio', `insert into gimnasios (nombre, slug) values ('X', 'x')`],
  ['crear un gimnasio sin ser super admin', `select crear_gimnasio('X', 'x', 'X', 'X', 'x@example.com')`],
  ['agregar personal', `insert into staff (gimnasio_id, rol, nombre, apellido, email) values (gimnasio_actual(), 'admin', 'X', 'X', 'x@example.com')`],
  ['cambiar el rol del personal', `update staff set rol = 'admin'`],
  ['crear un socio sin ser admin', `select crear_socio('X', 'X', 'x@example.com')`],
  ['editar un socio sin ser admin', `select editar_socio(id, 'X', 'X', email) from socios`],
  ['sumar personal sin ser admin', `select crear_staff('admin', 'X', 'X', 'x@example.com')`],
  ['editar al personal sin ser admin', `select editar_staff(gen_random_uuid(), 'admin', 'X', 'X', 'x@example.com')`],
  ['cargar una rutina sin ser del equipo', `select cargar_rutina(id, '[]') from socios`],
  ['corregir una rutina sin ser del equipo', `select corregir_rutina(id, gen_random_uuid(), '[]') from socios`],
  ['cambiar los días de una rutina por su cuenta', `select poner_dias(gen_random_uuid(), '[]')`],
  ['guardar un ejercicio sin ser del equipo', `select guardar_ejercicio(null, 'X', 'pecho', '{}')`],
  ['cambiar un gimnasio', `update gimnasios set nombre = 'X'`],
  ['leer las migraciones', 'select * from migraciones'],
  ['agregar un super admin', `insert into super_admins (nombre, email) values ('X', 'x@example.com')`],
  ['cambiar el correo de un super admin', `update super_admins set email = 'x@example.com'`],
  ['borrar un super admin', 'delete from super_admins'],
]) {
  test(`la app no puede ${que}`, async () => {
    await comoLaApp(vertice);
    await assert.rejects(db.query(sql), { code: SIN_PERMISO });
  });
}

test('la app ve el personal de su gimnasio y de ningún otro', async () => {
  for (const [gimnasio, email] of [[vertice, 'carla@example.com'], [otro, 'diego@example.com']]) {
    await db.query(`insert into staff (gimnasio_id, rol, nombre, apellido, email) values ($1, 'admin', 'Prueba', 'Prueba', $2)`, [gimnasio, email]);
  }
  await comoLaApp(vertice);
  assert.deepEqual((await db.query('select email from staff')).rows, [{ email: 'carla@example.com' }]);
  await db.query(`select set_config('app.gimnasio_id', '', true)`);
  assert.equal((await db.query('select email from staff')).rowCount, 0);
});

test('la app completa usuario_id del personal en su gimnasio, y no en otro', async () => {
  for (const gimnasio of [vertice, otro]) {
    await db.query(`insert into staff (gimnasio_id, rol, nombre, apellido, email) values ($1, 'admin', 'Prueba', 'Prueba', 'carla@example.com')`, [gimnasio]);
  }
  await comoLaApp(vertice);
  const { rows } = await db.query(`insert into usuarios ("name", "email", "emailVerified") values ('Carla', 'carla@prueba.example.com', true) returning id`);
  await db.query('update staff set usuario_id = $1', [rows[0].id]);
  await db.query('reset role');
  const enlazados = await db.query('select gimnasio_id from staff where usuario_id = $1', [rows[0].id]);
  assert.deepEqual(enlazados.rows, [{ gimnasio_id: vertice }]);
});

/** Alguien del personal de ese gimnasio, trabajando. */
async function comoStaff(rol, suyo, trabajaEn = suyo) {
  const { rows } = await db.query(
    `insert into staff (gimnasio_id, rol, nombre, apellido, email) values ($1, $2, 'Prueba', 'Prueba', 'staff@example.com') returning id`,
    [suyo, rol],
  );
  await comoLaApp(trabajaEn);
  await db.query(`select set_config('app.staff_id', $1, true)`, [rows[0].id]);
}

test('el admin crea y edita socios de su gimnasio, y no los de otro', async () => {
  const { rows } = await db.query('select id from socios where gimnasio_id = $1', [otro]);
  await comoStaff('admin', vertice);
  const nuevo = (await db.query(`select crear_socio('Nora', 'Prueba', null) as id`)).rows[0].id;
  const editar = async (id) => (await db.query(`select editar_socio($1, 'X', 'X', 'x@example.com') as encontrado`, [id])).rows[0].encontrado;
  assert.deepEqual([await editar(nuevo), await editar(rows[0].id)], [true, false]);
  assert.deepEqual(await correos(), ['ana@example.com', 'x@example.com']);
  await db.query('reset role');
  const ajenos = await db.query('select nombre, email from socios where gimnasio_id = $1', [otro]);
  assert.deepEqual(ajenos.rows, [{ nombre: 'Prueba', email: 'beto@example.com' }]);
});

for (const [quien, ...datos] of [
  ['el admin de otro gimnasio', 'admin', () => otro, () => vertice],
  ['un instructor', 'instructor', () => vertice, () => vertice],
  ['recepción', 'recepcion', () => vertice, () => vertice],
]) {
  for (const [que, sql] of [
    ['crear socios', `select crear_socio('X', 'X', null)`],
    ['sumar personal', `select crear_staff('admin', 'X', 'X', 'x@example.com')`],
    ['hacerse admin', `select editar_staff(staff_actual(), 'admin', 'X', 'X', 'x@example.com')`],
  ]) {
    test(`${quien} no puede ${que}`, async () => {
      const [rol, suyo, trabajaEn] = datos;
      await comoStaff(rol, suyo(), trabajaEn());
      await assert.rejects(db.query(sql), { code: SIN_PERMISO });
    });
  }
}

const RUTINA = [{ nombre: 'Uno', ejercicios: [] }];
const cargarRutina = async (socio) => (await db.query('select cargar_rutina($1, $2) as id', [socio, JSON.stringify(RUTINA)])).rows[0].id;
const corregirRutina = async (socio, rutina) =>
  (await db.query('select corregir_rutina($1, $2, $3) as pudo', [socio, rutina, JSON.stringify(RUTINA)])).rows[0].pudo;
const guardarEjercicio = async (id = null) => (await db.query(`select guardar_ejercicio($1, 'X', 'pecho', '{}') as id`, [id])).rows[0].id;
const socioDe = async (gimnasio) => (await db.query('select id from socios where gimnasio_id = $1', [gimnasio])).rows[0].id;

for (const rol of ['admin', 'instructor']) {
  test(`${rol === 'admin' ? 'un admin' : 'un instructor'} carga y corrige rutinas en su gimnasio, y no en otro`, async () => {
    const [suyo, ajeno] = [await socioDe(vertice), await socioDe(otro)];
    const { rows } = await db.query(
      `insert into rutinas (gimnasio_id, socio_id, dias_por_semana, desde) values ($1, $2, 1, '2026-01-01') returning id`,
      [otro, ajeno],
    );
    await comoStaff(rol, vertice);
    const rutina = await cargarRutina(suyo);
    assert.ok(rutina);
    assert.equal(await cargarRutina(ajeno), null);
    assert.deepEqual([await corregirRutina(suyo, rutina), await corregirRutina(ajeno, rows[0].id)], [true, false]);
  });
}

for (const [quien, rol, suyo] of [['el instructor de otro gimnasio', 'instructor', () => otro], ['recepción', 'recepcion', () => vertice]]) {
  for (const [que, hacer] of [
    ['cargar rutinas', cargarRutina],
    ['corregir rutinas', (socio) => corregirRutina(socio, null)],
    ['guardar ejercicios', () => guardarEjercicio()],
  ]) {
    test(`${quien} no puede ${que}`, async () => {
      const socio = await socioDe(vertice);
      await comoStaff(rol, suyo(), vertice);
      await assert.rejects(hacer(socio), { code: SIN_PERMISO });
    });
  }
}

test('un gimnasio corrige sus ejercicios, y no los comunes ni los de otro', async () => {
  const { rows } = await db.query(
    `insert into ejercicios (gimnasio_id, nombre, musculo_principal) values (null, 'Común de prueba', 'gemelos'), ($1, 'Ajeno', 'gemelos') returning id`,
    [otro],
  );
  await comoStaff('instructor', vertice);
  const propio = await guardarEjercicio();
  assert.equal(await guardarEjercicio(propio), propio);
  for (const { id } of rows) assert.equal(await guardarEjercicio(id), null);
});

test('un gimnasio no puede usar la dirección de la plataforma', async () => {
  await assert.rejects(db.query(`insert into gimnasios (nombre, slug) values ('X', 'admin')`), { code: NO_CUMPLE });
});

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
