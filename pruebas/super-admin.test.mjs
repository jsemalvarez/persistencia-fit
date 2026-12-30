// Prueba la entrada del super admin, lo que ve de los gimnasios y cómo los crea, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { agregar, alTerminar, db, gimnasio, otro } from './ayuda.mjs';

process.env.DOMINIO = 'localhost';
process.env.CORREO = 'consola';

const { POST: pedir } = await import('@/app/api/ingreso/codigo/route');
const { POST: entrar } = await import('@/app/api/ingreso/entrar/route');
const { GET: sesion, DELETE: cerrar } = await import('@/app/api/ingreso/sesion/route');
const { POST: crear } = await import('@/app/api/gimnasios/route');
const { resumir } = await import('@/servidor/autenticacion');
const { transaccion } = await import('@/servidor/base');
const { crearGimnasio, gimnasiosDeLaPlataforma } = await import('@/servidor/plataforma');

const dominio = `${gimnasio.nombre}.example.com`;
const ana = `ana@${dominio}`;
const caro = `caro@${dominio}`;
const consola = mock.method(console, 'log', () => {});
let superAdmin;
let jefa; // una nueva en cada prueba, porque hay que esperar un minuto entre un código y el siguiente
let numero = 0;

beforeEach(async () => {
  numero += 1;
  jefa = `jefa${numero}@${dominio}`;
  superAdmin = await agregar('super_admins', { nombre: 'Jefa', email: jefa });
});
alTerminar.push(async () => {
  const lugares = ['plataforma', gimnasio.id];
  const correos = [ana, caro, ...Array.from({ length: numero }, (_, i) => `jefa${i + 1}@${dominio}`)];
  const claves = lugares.flatMap((l) => [`conexion ${l} ${dominio}`, ...correos.map((c) => `codigo ${l} ${c}`)]);
  await db.query('delete from intentos where clave = any($1)', [claves.map(resumir)]); // solo los suyos: otras pruebas corren a la vez
  await db.query('delete from staff where gimnasio_id in (select id from gimnasios where slug like $1)', [`${gimnasio.nombre}-%`]);
  await db.query('delete from gimnasios where slug like $1', [`${gimnasio.nombre}-%`]);
  await db.query('delete from super_admins where email like $1', [`%@${dominio}`]);
  await db.query('delete from usuarios where "email" like $1', [`%@${dominio}`]);
  await db.query('delete from usuario_codigos where "identifier" like $1', [`%@${dominio}`]);
});

async function llamar(ruta, metodo, { datos, cookie, lugar = 'admin' } = {}) {
  const host = `${lugar}.localhost:3100`;
  const headers = new Headers({ host, 'x-forwarded-for': dominio });
  if (cookie) headers.set('cookie', cookie);
  const respuesta = await ruta(new Request(`http://${host}/`, { method: metodo, headers, body: datos && JSON.stringify(datos) }));
  return { estado: respuesta.status, datos: await respuesta.json(), cookie: respuesta.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
}

async function ingresar(correo, lugar) {
  assert.equal((await llamar(pedir, 'POST', { datos: { correo }, lugar })).estado, 200);
  const [mensaje] = consola.mock.calls.at(-1).arguments;
  const entrada = await llamar(entrar, 'POST', { datos: { correo, codigo: mensaje.match(/código es (\d{6})/)[1] }, lugar });
  assert.equal(entrada.estado, 200);
  return { cookie: entrada.cookie, mensaje };
}

test('el super admin entra por la dirección de la plataforma, y puede salir', async () => {
  const { cookie, mensaje } = await ingresar(jefa);
  assert.match(mensaje, /Persistencia Fit: tu código/);
  const quien = await llamar(sesion, 'GET', { cookie });
  assert.deepEqual([quien.estado, quien.datos], [200, { rol: 'super-admin', nombre: 'Jefa', color: 'azul' }]);
  assert.equal((await llamar(cerrar, 'DELETE', { cookie })).estado, 200);
  assert.equal((await llamar(sesion, 'GET', { cookie })).estado, 401); // aunque alguien se haya guardado la cookie
});

test('un socio no puede entrar a la plataforma, ni pidiendo el código ni con su sesión', async () => {
  await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Ana', apellido: 'Prueba', email: ana, fecha_alta: '2026-01-01' });
  assert.deepEqual((await llamar(pedir, 'POST', { datos: { correo: ana } })).datos, { error: 'desconocido' });
  const { cookie } = await ingresar(ana, gimnasio.nombre);
  assert.equal((await llamar(sesion, 'GET', { cookie, lugar: gimnasio.nombre })).estado, 200);
  assert.equal((await llamar(sesion, 'GET', { cookie })).estado, 401);
});

test('el super admin no entra a la app de un gimnasio por serlo', async () => {
  const { cookie } = await ingresar(jefa);
  assert.equal((await llamar(sesion, 'GET', { cookie, lugar: gimnasio.nombre })).estado, 401);
  assert.equal((await llamar(pedir, 'POST', { datos: { correo: jefa }, lugar: gimnasio.nombre })).estado, 404);
});

test('ve todos los gimnasios, con cuántos socios tiene cada uno', async () => {
  const antes = await gimnasiosDeLaPlataforma(superAdmin);
  await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Beto', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  const lista = await gimnasiosDeLaPlataforma(superAdmin);
  const de = (gimnasios, { id }) => gimnasios.find((g) => g.id === id);
  assert.deepEqual(de(lista, gimnasio), { ...de(antes, gimnasio), socios: de(antes, gimnasio).socios + 1 });
  assert.deepEqual(de(lista, otro), { id: otro.id, nombre: otro.nombre, direccion: otro.nombre, socios: 0, admins: [] });
});

const NUEVO = { nombre: ' Gimnasio  Norte ', direccion: `${gimnasio.nombre}-norte`, adminNombre: 'Laura', adminApellido: 'Prueba', adminCorreo: 'Laura@Example.com ' };

test('crea un gimnasio con su admin, y aparece en la lista', async () => {
  const { cookie } = await ingresar(jefa);
  const { estado, datos } = await llamar(crear, 'POST', { datos: NUEVO, cookie });
  assert.deepEqual([estado, datos.direccion], [201, NUEVO.direccion]);
  assert.deepEqual(
    (await gimnasiosDeLaPlataforma(superAdmin)).find(({ id }) => id === datos.id),
    { id: datos.id, nombre: 'Gimnasio Norte', direccion: NUEVO.direccion, socios: 0, admins: [{ nombre: 'Laura Prueba', correo: 'laura@example.com' }] },
  );
  const { rows } = await db.query('select zona_horaria from gimnasios where id = $1', [datos.id]);
  assert.equal(rows[0].zona_horaria, 'America/Argentina/Buenos_Aires');
});

test('no crea dos con la misma dirección, ni usa las que están reservadas', async () => {
  const { cookie } = await ingresar(jefa);
  for (const direccion of [otro.nombre, 'admin', 'www']) {
    const { estado, datos } = await llamar(crear, 'POST', { datos: { ...NUEVO, direccion }, cookie });
    assert.deepEqual([estado, datos], [409, { error: 'ocupada' }], direccion);
  }
});

test('con datos que faltan o están mal no crea nada', async () => {
  const { cookie } = await ingresar(jefa);
  const direccion = `${gimnasio.nombre}-mal`;
  for (const mal of [{ nombre: ' ' }, { direccion: 'con espacio' }, { adminNombre: '' }, { adminApellido: 7 }, { adminCorreo: 'laura' }]) {
    assert.equal((await llamar(crear, 'POST', { datos: { ...NUEVO, direccion, ...mal }, cookie })).estado, 400, JSON.stringify(mal));
  }
  // Aunque el servidor no lo revisara, sin admin tampoco queda el gimnasio.
  await assert.rejects(crearGimnasio(superAdmin, { ...NUEVO, direccion, adminCorreo: 'laura' }));
  assert.equal((await db.query('select from gimnasios where slug = $1', [direccion])).rowCount, 0);
});

test('solo un super admin puede crear gimnasios, y solo desde la plataforma', async () => {
  const datos = { ...NUEVO, direccion: `${gimnasio.nombre}-ajeno` };
  const { cookie } = await ingresar(jefa);
  assert.equal((await llamar(crear, 'POST', { datos })).estado, 401);
  assert.equal((await llamar(crear, 'POST', { datos, cookie, lugar: gimnasio.nombre })).estado, 404);
  await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Caro', apellido: 'Prueba', email: caro, fecha_alta: '2026-01-01' });
  assert.equal((await llamar(crear, 'POST', { datos, cookie: (await ingresar(caro, gimnasio.nombre)).cookie })).estado, 401);
  await assert.rejects(crearGimnasio(gimnasio.id, datos), { code: '42501' }); // la base tampoco lo deja
  assert.equal((await db.query('select from gimnasios where slug = $1', [datos.direccion])).rowCount, 0);
});

test('quien no es super admin no puede contar los socios, y el super admin no ve quiénes son', async () => {
  const contar = (quien) =>
    transaccion(async (app) => {
      if (quien) await app.query(`select set_config('app.super_admin_id', $1, true)`, [quien]);
      return [(await app.query('select * from socios_por_gimnasio()')).rowCount > 0, (await app.query('select * from socios')).rowCount];
    });
  assert.deepEqual(await contar(), [false, 0]);
  assert.deepEqual(await contar(gimnasio.id), [false, 0]);
  assert.deepEqual(await contar(superAdmin), [true, 0]);
});
