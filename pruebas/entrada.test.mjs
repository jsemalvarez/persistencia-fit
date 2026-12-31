// Prueba la entrada del gimnasio contra la base local: quién la autoriza, qué equipo puede leer pases y cómo quedan los ingresos.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, gimnasio, otro, socio, ZONA } from './ayuda.mjs';

const { POST: leer } = await import('@/app/api/entrada/route');
const { POST: autorizar } = await import('@/app/api/dispositivos/route');
const { DELETE: quitar } = await import('@/app/api/dispositivos/[id]/route');
const { comoDispositivo, comoSocio, comoStaff, enGimnasio } = await import('@/servidor/base');
const { autorizarEntrada, entradaDelPedido, entradasDelGimnasio, quitarEntrada, registrarIngreso } = await import('@/servidor/entrada');
const { mostrarPase, paseDelSocio } = await import('@/servidor/pase');
const { semanaDelSocio } = await import('@/servidor/semana');

const SIN_PERMISO = { code: '42501' };

const agregarStaff = (rol, donde = gimnasio) =>
  agregar('staff', { gimnasio_id: donde.id, rol, nombre: 'Carla', apellido: 'Prueba', email: `${rol}${Math.random()}@example.com`.toLowerCase() });

let admin;
let galleta; // la que guarda el navegador de la entrada
let entrada;

const comoEquipo = (cookie, lugar = gimnasio) => new Headers({ host: `${lugar.nombre}.localhost:3100`, cookie });
const autorizada = async (cookie = galleta, lugar = gimnasio) => (await entradaDelPedido(lugar, comoEquipo(cookie, lugar)))?.id ?? null;

beforeEach(async () => {
  admin = await agregarStaff('admin');
  galleta = (await autorizarEntrada(gimnasio, admin)).split(';')[0];
  entrada = await autorizada();
});

const pase = (deQuien = socio, donde = gimnasio) => paseDelSocio(donde, deQuien).codigo;
const pasar = (codigo = pase()) => registrarIngreso(gimnasio, entrada, codigo);
const ingresos = async () => (await db.query('select entro_en, dispositivo_id from ingresos where socio_id = $1 order by entro_en', [socio])).rows;
const correr = (minutos) => db.query('update ingresos set entro_en = entro_en - make_interval(mins => $1) where socio_id = $2', [minutos, socio]);

async function llamar(ruta, { cookie, lugar = gimnasio.nombre, datos = {}, id } = {}) {
  const host = `${lugar}.localhost:3100`;
  const headers = new Headers({ host, ...(cookie && { cookie }) });
  const respuesta = await ruta(new Request(`http://${host}/`, { method: 'POST', headers, body: JSON.stringify(datos) }), { params: Promise.resolve({ id }) });
  return { estado: respuesta.status, datos: await respuesta.json(), cookies: respuesta.headers.getSetCookie() };
}

test('al mostrar el pase queda anotado que entró, a qué hora y qué equipo lo leyó', async () => {
  const saludo = await pasar();
  const [ingreso, ...mas] = await ingresos();
  assert.deepEqual([mas.length, ingreso.dispositivo_id], [0, entrada]);
  const hora = new Intl.DateTimeFormat('es-AR', { timeStyle: 'short', hourCycle: 'h23', timeZone: ZONA }).format(ingreso.entro_en);
  assert.deepEqual({ ...saludo, ingreso: '' }, { ingreso: '', nombre: 'Ana', color: 'azul', hora, nuevo: true });
  const { vino, hoy } = await semanaDelSocio(gimnasio, socio);
  assert.deepEqual(vino, [hoy]);
});

test('si lo muestra de nuevo al rato es la misma visita; más tarde, otra', async () => {
  const primera = await pasar();
  await correr(119);
  const otraVez = await pasar();
  assert.deepEqual([otraVez.ingreso, otraVez.nuevo, (await ingresos()).length], [primera.ingreso, false, 1]);
  await correr(2);
  assert.equal((await pasar()).nuevo, true);
  assert.equal((await ingresos()).length, 2);
});

test('el celular se entera de que se lo leyeron porque cambia su último ingreso', async () => {
  const ultimo = async () => (await mostrarPase(gimnasio, socio)).ingreso;
  assert.equal(await ultimo(), null);
  const { ingreso } = await pasar();
  assert.equal(await ultimo(), ingreso);
  await pasar(); // la misma visita: no cambia
  assert.equal(await ultimo(), ingreso);
  await correr(121);
  const { ingreso: otro } = await pasar();
  assert.notEqual(otro, ingreso);
  assert.equal(await ultimo(), otro);
});

test('dos lecturas a la vez anotan una sola', async () => {
  const codigo = pase();
  const saludos = await Promise.all([pasar(codigo), pasar(codigo), pasar(codigo)]);
  assert.deepEqual(saludos.map(({ nuevo }) => nuevo).sort(), [false, false, true]);
  assert.equal((await ingresos()).length, 1);
});

test('un código vencido, de otro gimnasio o que no es un pase no anota nada', async () => {
  const deOtro = await agregar('socios', { gimnasio_id: otro.id, nombre: 'Beto', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  const vencido = paseDelSocio(gimnasio, socio, Date.now() - 61_000).codigo;
  for (const codigo of [vencido, pase(deOtro, otro), pase(socio, otro), pase(deOtro), 'hola', '']) assert.equal(await pasar(codigo), null, codigo);
  assert.equal((await db.query('select from ingresos where socio_id = any($1)', [[socio, deOtro]])).rowCount, 0);
});

test('el equipo se reconoce por su clave, que en la base no está, y solo en su gimnasio', async () => {
  assert.match(galleta, /^entrada=[\w-]{43}$/);
  assert.ok(entrada);
  assert.equal(await autorizada(`ingreso.algo=1; ${galleta}; otra=2`), entrada);
  assert.equal(await autorizada(galleta, otro), null);
  assert.equal(await autorizada(galleta.slice(0, -1) + (galleta.endsWith('A') ? 'B' : 'A')), null);
  assert.equal(await autorizada(''), null);
  const { rows } = await db.query('select clave from dispositivos where id = $1', [entrada]);
  assert.ok(!galleta.includes(rows[0].clave));
});

test('al quitarla deja de servir al instante, y lo que leyó queda', async () => {
  await pasar();
  assert.equal(await quitarEntrada(gimnasio, admin, entrada), true);
  assert.equal(await autorizada(), null);
  await assert.rejects(pasar(), SIN_PERMISO);
  assert.equal((await ingresos()).length, 1);
  assert.equal(await quitarEntrada(gimnasio, admin, entrada), false);
  assert.equal(await quitarEntrada(gimnasio, admin, 'cualquier cosa'), false);
});

test('la lista tiene las que sirven en ese gimnasio, y quién las autorizó', async () => {
  const lista = async (donde = gimnasio) => (await entradasDelGimnasio(donde)).map(({ id }) => id);
  const { desde, hora, quien } = (await entradasDelGimnasio(gimnasio)).find(({ id }) => id === entrada);
  assert.match(desde, /^\d{4}-\d\d-\d\d$/);
  assert.match(hora, /^\d\d:\d\d$/);
  assert.equal(quien, 'Carla');
  assert.ok(!(await lista(otro)).includes(entrada));
  await quitarEntrada(gimnasio, admin, entrada);
  assert.ok(!(await lista()).includes(entrada));
});

test('la base no deja autorizar, quitar ni anotar a quien no corresponde', async () => {
  const instructor = await agregarStaff('instructor');
  const deOtro = await agregarStaff('admin', otro);
  for (const quien of [instructor, deOtro, socio]) {
    await assert.rejects(autorizarEntrada(gimnasio, quien), SIN_PERMISO);
    await assert.rejects(quitarEntrada(gimnasio, quien, entrada), SIN_PERMISO);
  }
  assert.equal(await quitarEntrada(otro, deOtro, entrada), false); // es admin, pero de otro
  const anotar = (tx) => tx.query('select registrar_ingreso($1)', [socio]);
  await assert.rejects(comoStaff(gimnasio.id, admin, anotar), SIN_PERMISO);
  await assert.rejects(comoSocio(gimnasio.id, socio, anotar), SIN_PERMISO); // que nadie se anote desde su casa
  await assert.rejects(comoDispositivo(otro.id, entrada, anotar), SIN_PERMISO);
  await assert.rejects(enGimnasio(gimnasio.id, (tx) => tx.query('insert into ingresos (gimnasio_id, socio_id) values ($1, $2)', [gimnasio.id, socio])), SIN_PERMISO);
  await assert.rejects(enGimnasio(gimnasio.id, (tx) => tx.query('update dispositivos set quitado_en = null')), SIN_PERMISO);
  assert.equal((await ingresos()).length, 0);
});

test('la API lee un pase desde la entrada, y corre el vencimiento de su cookie', async () => {
  const { estado, datos, cookies } = await llamar(leer, { cookie: galleta, datos: { codigo: pase() } });
  assert.deepEqual([estado, datos.nombre, datos.nuevo], [200, 'Ana', true]);
  assert.ok(cookies[0].startsWith(`${galleta}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax`));

  const mal = await llamar(leer, { cookie: galleta, datos: { codigo: 'hola' } });
  assert.deepEqual([mal.estado, mal.datos], [400, { error: 'pase' }]);
  for (const datos of [{}, { codigo: 5 }, null]) assert.equal((await llamar(leer, { cookie: galleta, datos })).estado, 400);
});

test('sin autorizar no se leen pases, ni se autoriza o se quita sin ser admin', async () => {
  const datos = { codigo: pase() };
  assert.deepEqual((await llamar(leer, { datos })).datos, { error: 'sesion' });
  assert.equal((await llamar(leer, { datos, cookie: galleta, lugar: otro.nombre })).estado, 401);
  assert.equal((await llamar(leer, { datos, cookie: galleta, lugar: 'admin' })).estado, 404); // la plataforma no es un gimnasio
  for (const cookie of [undefined, galleta]) {
    assert.equal((await llamar(autorizar, { cookie })).estado, 401);
    assert.equal((await llamar(quitar, { cookie, id: entrada })).estado, 401);
  }
  assert.equal(await autorizada(), entrada);
});
