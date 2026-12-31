// Prueba dar de baja a un socio y volver a darlo de alta, contra la base local: quién puede, qué deja de poder hacer el socio, de dónde sale, qué queda guardado y cómo vuelve. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { agregar, alTerminar, db, dia, gimnasio, otro } from './ayuda.mjs';

process.env.DOMINIO = 'localhost';
process.env.CORREO = 'consola';

const { POST: pedir } = await import('@/app/api/ingreso/codigo/route');
const { POST: entrar } = await import('@/app/api/ingreso/entrar/route');
const { GET: sesion } = await import('@/app/api/ingreso/sesion/route');
const { GET: pedirPase } = await import('@/app/api/pase/route');
const { POST: crear } = await import('@/app/api/socios/route');
const { PUT: editar } = await import('@/app/api/socios/[id]/route');
const { PUT: baja, DELETE: alta } = await import('@/app/api/socios/[id]/baja/route');
const { cargarRutina, rutinaCargada } = await import('@/servidor/armar-rutina');
const { resumir } = await import('@/servidor/autenticacion');
const { comoStaff } = await import('@/servidor/base');
const { cargarCuota } = await import('@/servidor/cargar-cuota');
const { autorizarEntrada, entradaDelPedido, registrarIngreso } = await import('@/servidor/entrada');
const { empezarEntrenamiento } = await import('@/servidor/entrenamiento');
const { cargarIngreso } = await import('@/servidor/ingresos');
const { pagosDelSocio } = await import('@/servidor/pagos');
const { paseDelSocio } = await import('@/servidor/pase');
const { gimnasiosDeLaPlataforma } = await import('@/servidor/plataforma');
const { quienDebe } = await import('@/servidor/quien-debe');
const { rutinaDelSocio } = await import('@/servidor/rutina');
const { quienesEntrenan, rutinasPorArmar } = await import('@/servidor/sala');
const { crearSocio, cuantosDadosDeBaja, dadosDeBaja, darDeAlta, darDeBaja, socioDelGimnasio, sociosDelGimnasio } = await import('@/servidor/socios');

const SIN_PERMISO = { code: '42501' };
const NADIE = '00000000-0000-0000-0000-000000000000';
const dominio = `${gimnasio.nombre}.example.com`;
const consola = mock.method(console, 'log', () => {});
const correos = []; // para borrar lo que dejó cada uno al entrar

let numero = 0;
const correoNuevo = (quien) => correos[correos.push(`${quien}${numero}@${dominio}`) - 1];
const personal = async (rol, donde = gimnasio) => {
  const email = correoNuevo(donde === gimnasio ? rol : `${rol}.otro.`);
  return { email, id: await agregar('staff', { gimnasio_id: donde.id, rol, nombre: 'Carla', apellido: 'Prueba', email }) };
};
const mensual = await agregar('planes', { gimnasio_id: gimnasio.id, nombre: 'Mensual', precio: 100, vencimiento: 'mes_desde_alta' });
const press = await agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: 'Press', musculo_principal: 'pecho', musculos_secundarios: [] });

let admin;
let beto; // el socio que se da de baja, con su correo
let correo;
beforeEach(async () => {
  numero += 1;
  // Si quedara uno leyendo pases, al empezar a entrenar se le avisaría al socio que no entró.
  await db.query('update dispositivos set quitado_en = now() where gimnasio_id = $1 and quitado_en is null', [gimnasio.id]);
  admin = await personal('admin');
  correo = correoNuevo('beto');
  beto = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Beto', apellido: 'Prueba', email: correo, fecha_alta: '2026-01-01' });
});
alTerminar.push(async () => {
  const claves = [gimnasio, otro].flatMap(({ id }) => [`conexion ${id} ${dominio}`, ...correos.map((c) => `codigo ${id} ${c}`)]);
  await db.query('delete from intentos where clave = any($1)', [claves.map(resumir)]);
  await db.query('delete from usuarios where "email" like $1', [`%@${dominio}`]);
  await db.query('delete from usuario_codigos where "identifier" like $1', [`%@${dominio}`]);
  await db.query('delete from super_admins where email like $1', [`%@${dominio}`]);
});

async function llamar(ruta, { metodo = 'POST', datos, cookie, id, lugar = gimnasio.nombre } = {}) {
  const host = `${lugar}.localhost:3100`;
  const headers = new Headers({ host, 'x-forwarded-for': dominio, ...(cookie && { cookie }) });
  const respuesta = await ruta(new Request(`http://${host}/`, { method: metodo, headers, body: datos && JSON.stringify(datos) }), { params: Promise.resolve({ id }) });
  return { estado: respuesta.status, datos: await respuesta.json(), cookie: respuesta.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
}
const mandados = () => consola.mock.calls.map(({ arguments: [texto] }) => texto).filter((texto) => /código es/.test(texto));
async function ingresar(quien) {
  assert.equal((await llamar(pedir, { datos: { correo: quien } })).estado, 200);
  const codigo = mandados().at(-1).match(/código es (\d{6})/)[1];
  const { estado, cookie } = await llamar(entrar, { datos: { correo: quien, codigo } });
  assert.equal(estado, 200);
  return cookie;
}
const pedirAlta = (cookie, cambios) => llamar(alta, { metodo: 'DELETE', cookie, id: beto, ...cambios });
const pedirBaja = (cookie, cambios) => llamar(baja, { metodo: 'PUT', cookie, id: beto, ...cambios });
const quienEs = async (cookie) => (await llamar(sesion, { metodo: 'GET', cookie })).estado;
const cargar = () =>
  cargarRutina(gimnasio, admin.id, beto, [
    { nombre: 'Pecho', ejercicios: [{ ejercicio: press, series: 2, repsMin: 8, repsMax: 10, peso: 60, distintas: null, descanso: 90, nota: null }] },
  ]);
const pagar = (desde, medio = 'efectivo') => cargarCuota(gimnasio, admin.id, beto, { plan: mensual, precio: '100', medio, desde: dia(desde) });

test('el admin lo da de baja, y queda quién fue y cuándo', async () => {
  const cookie = await ingresar(admin.email);
  assert.deepEqual(await pedirBaja(cookie), { estado: 200, datos: { ok: true }, cookie: '' });
  const comoQuedo = async () => (await db.query(`select baja_por, baja_en from socios where id = $1`, [beto])).rows[0];
  const primera = await comoQuedo();
  assert.equal(primera.baja_por, admin.id);
  assert.ok(Date.now() - primera.baja_en < 60_000);

  // Si dos lo piden a la vez, para el segundo también salió bien, y queda el primero.
  const otra = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'admin', nombre: 'Otra', apellido: 'Prueba', email: correoNuevo('otra') });
  assert.equal(await darDeBaja(gimnasio, otra, beto), true);
  assert.deepEqual(await comoQuedo(), primera);
});

test('nadie más puede: ni un instructor, ni un socio, ni el admin de otro gimnasio', async () => {
  const instructor = await personal('instructor');
  assert.deepEqual((await pedirBaja(await ingresar(instructor.email))).datos, { error: 'permiso' });
  assert.deepEqual((await pedirBaja(await ingresar(correo))).datos, { error: 'permiso' });
  assert.deepEqual((await pedirBaja()).datos, { error: 'sesion' });
  // Y tampoco si la app se equivocara: lo controla la base.
  await assert.rejects(darDeBaja(gimnasio, instructor.id, beto), SIN_PERMISO);
  assert.equal(await darDeBaja(otro, (await personal('admin', otro)).id, beto), false);
  assert.ok(await socioDelGimnasio(gimnasio, beto));
});

test('de uno que no existe, lo dice', async () => {
  const cookie = await ingresar(admin.email);
  for (const id of [NADIE, 'cualquiera']) assert.deepEqual((await pedirBaja(cookie, { id })).datos, { error: 'no_existe' });
});

test('se le corta la app en el momento, y al querer entrar le dice por qué', async () => {
  const cookie = await ingresar(correo);
  assert.equal(await quienEs(cookie), 200);
  await darDeBaja(gimnasio, admin.id, beto);
  assert.equal(await quienEs(cookie), 401);
  assert.deepEqual((await llamar(pedirPase, { metodo: 'GET', cookie })).datos, { error: 'sesion' });

  const cuantos = mandados().length;
  const { estado, datos } = await llamar(pedir, { datos: { correo } });
  assert.deepEqual([estado, datos], [403, { error: 'baja' }]);
  assert.equal(mandados().length, cuantos);
});

test('un código que ya tenía tampoco le sirve', async () => {
  await llamar(pedir, { datos: { correo } });
  const codigo = mandados().at(-1).match(/código es (\d{6})/)[1];
  await darDeBaja(gimnasio, admin.id, beto);
  assert.deepEqual((await llamar(entrar, { datos: { correo, codigo } })).datos, { error: 'vencido' });
});

test('en otro gimnasio sigue entrando, y si trabaja en este entra al panel', async () => {
  await agregar('socios', { gimnasio_id: otro.id, nombre: 'Beto', apellido: 'Prueba', email: correo, fecha_alta: '2026-01-01' });
  await darDeBaja(gimnasio, admin.id, beto);
  assert.equal((await llamar(pedir, { datos: { correo }, lugar: otro.nombre })).estado, 200);
  await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'instructor', nombre: 'Beto', apellido: 'Prueba', email: correo });
  const cookie = await ingresar(correo);
  assert.equal((await llamar(sesion, { metodo: 'GET', cookie })).datos.rol, 'instructor');
});

test('su pase no abre, tampoco si había entrado hace un rato', async () => {
  const galleta = (await autorizarEntrada(gimnasio, admin.id)).split(';')[0];
  const { id: entrada } = await entradaDelPedido(gimnasio, new Headers({ host: `${gimnasio.nombre}.localhost:3100`, cookie: galleta }));
  const pasar = () => registrarIngreso(gimnasio, entrada, paseDelSocio(gimnasio, beto).codigo);
  const cuantos = async () => (await db.query('select from ingresos where socio_id = $1', [beto])).rowCount;

  assert.equal((await pasar()).nombre, 'Beto');
  await darDeBaja(gimnasio, admin.id, beto);
  assert.equal(await pasar(), null);
  await db.query(`update ingresos set entro_en = entro_en - interval '3 hours' where socio_id = $1`, [beto]);
  assert.equal(await pasar(), null);
  assert.equal(await cuantos(), 1);
});

test('sale de Socios, de la sala, de las rutinas por armar, de quién debe y de la cuenta de la plataforma', async () => {
  const superAdmin = await agregar('super_admins', { nombre: 'Jefa', email: correoNuevo('jefa') });
  await agregar('suscripciones', { gimnasio_id: gimnasio.id, socio_id: beto, plan_id: mensual, desde: dia(-33), hasta: dia(-3), precio: 100 });
  const esta = (lista) => lista.some(({ id }) => id === beto);
  const donde = async () => ({
    socios: esta(await sociosDelGimnasio(gimnasio)),
    pagina: (await socioDelGimnasio(gimnasio, beto)) !== null,
    sala: esta((await quienesEntrenan(gimnasio)).gente),
    porArmar: (await rutinasPorArmar(gimnasio)).total,
    debe: esta((await quienDebe(gimnasio)).vencidas),
    cuantos: (await gimnasiosDeLaPlataforma(superAdmin)).find(({ id }) => id === gimnasio.id).socios,
  });

  const sinRutina = await donde();
  await cargar();
  await empezarEntrenamiento(gimnasio, beto, (await rutinaDelSocio(gimnasio, beto)).dias[0].id);
  const antes = await donde();
  assert.deepEqual(antes, { ...sinRutina, sala: true, porArmar: sinRutina.porArmar - 1 });
  assert.deepEqual([antes.socios, antes.pagina, antes.debe], [true, true, true]);

  await darDeBaja(gimnasio, admin.id, beto);
  assert.deepEqual(await donde(), { socios: false, pagina: false, sala: false, porArmar: antes.porArmar, debe: false, cuantos: antes.cuantos - 1 });
  assert.equal((await quienesEntrenan(gimnasio, beto)).ficha, null);
});

test('uno sin rutina deja de estar entre las que hay que armar', async () => {
  const { total } = await rutinasPorArmar(gimnasio);
  await darDeBaja(gimnasio, admin.id, beto);
  assert.equal((await rutinasPorArmar(gimnasio)).total, total - 1);
});

test('no se borra nada de lo suyo', async () => {
  await cargar();
  await pagar(0);
  await cargarIngreso(gimnasio, admin.id, beto, 'hoy');
  await empezarEntrenamiento(gimnasio, beto, (await rutinaDelSocio(gimnasio, beto)).dias[0].id);
  const loSuyo = async () => ({
    rutina: await rutinaCargada(gimnasio, beto),
    pagos: await pagosDelSocio(gimnasio, beto),
    ingresos: (await db.query('select * from ingresos where socio_id = $1', [beto])).rows,
    sesiones: (await db.query('select * from sesiones where socio_id = $1', [beto])).rows,
    datos: (await db.query('select nombre, apellido, email, fecha_alta::text, color from socios where id = $1', [beto])).rows,
  });
  const antes = await loSuyo();
  assert.deepEqual([antes.pagos.pagos.length, antes.ingresos.length, antes.sesiones.length], [1, 1, 1]);
  await darDeBaja(gimnasio, admin.id, beto);
  assert.deepEqual(await loSuyo(), antes);
});

test('si alguien tenía su página abierta, ya no le puede cargar nada', async () => {
  await cargar();
  const { id: hoyLeToca } = (await rutinaDelSocio(gimnasio, beto)).dias[0];
  await darDeBaja(gimnasio, admin.id, beto);
  assert.deepEqual(await cargar(), { error: 'no_existe' });
  assert.deepEqual(await pagar(0), { error: 'no_existe' });
  assert.deepEqual(await cargarIngreso(gimnasio, admin.id, beto, 'hoy'), { error: 'no_existe' });
  await assert.rejects(empezarEntrenamiento(gimnasio, beto, hoyLeToca), { constraint: 'dado_de_baja' });
  assert.equal((await rutinaCargada(gimnasio, beto)).dias[0].nombre, 'Pecho'); // la que usaba sigue siendo la suya
});

test('la app no lo puede dar de baja por otro camino', async () => {
  await assert.rejects(comoStaff(gimnasio.id, admin.id, (app) => app.query('update socios set baja_en = now() where id = $1', [beto])), SIN_PERMISO);
});

test('al darlo de alta vuelve con todo como estaba, y entra sin otro código', async () => {
  await cargar();
  await pagar(0);
  const cookie = await ingresar(correo);
  const loSuyo = async () => [
    await socioDelGimnasio(gimnasio, beto),
    await rutinaDelSocio(gimnasio, beto),
    await pagosDelSocio(gimnasio, beto),
    (await db.query('select * from socios where id = $1', [beto])).rows,
  ];
  const antes = await loSuyo();
  await darDeBaja(gimnasio, admin.id, beto);
  assert.deepEqual((await pedirAlta(await ingresar(admin.email))).datos, { ok: true });
  assert.deepEqual(await loSuyo(), antes);
  assert.ok((await sociosDelGimnasio(gimnasio)).some(({ id }) => id === beto));
  assert.equal(await quienEs(cookie), 200);
  assert.deepEqual(await cargarIngreso(gimnasio, admin.id, beto, 'hoy'), { ok: true });
});

test('solo el admin de su gimnasio lo puede dar de alta', async () => {
  await darDeBaja(gimnasio, admin.id, beto);
  const instructor = await personal('instructor');
  assert.deepEqual((await pedirAlta(await ingresar(instructor.email))).datos, { error: 'permiso' });
  assert.deepEqual((await pedirAlta()).datos, { error: 'sesion' });
  await assert.rejects(darDeAlta(gimnasio, instructor.id, beto), SIN_PERMISO);
  assert.equal(await darDeAlta(otro, (await personal('admin', otro)).id, beto), false);
  for (const id of [NADIE, 'cualquiera']) assert.equal(await darDeAlta(gimnasio, admin.id, id), false);
  assert.equal(await socioDelGimnasio(gimnasio, beto), null);
});

test('dar de alta a uno que ya está no cambia nada, y otra baja anota la nueva', async () => {
  assert.equal(await darDeAlta(gimnasio, admin.id, beto), true);
  await darDeBaja(gimnasio, admin.id, beto);
  await darDeAlta(gimnasio, admin.id, beto);
  const otra = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'admin', nombre: 'Otra', apellido: 'Prueba', email: correoNuevo('otra') });
  await darDeBaja(gimnasio, otra, beto);
  assert.equal((await dadosDeBaja(gimnasio)).find(({ id }) => id === beto).quien, 'Otra');
});

test('los dados de baja van del último al primero, con quién lo hizo y el día del gimnasio', async () => {
  const antes = await cuantosDadosDeBaja(gimnasio);
  const sinCorreo = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Zoe', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  await darDeBaja(gimnasio, admin.id, sinCorreo);
  await darDeBaja(gimnasio, admin.id, beto);
  const lista = await dadosDeBaja(gimnasio);
  assert.deepEqual(lista.slice(0, 2), [
    { id: beto, nombre: 'Beto', apellido: 'Prueba', correo, desde: dia(0), quien: 'Carla' },
    { id: sinCorreo, nombre: 'Zoe', apellido: 'Prueba', correo: null, desde: dia(0), quien: 'Carla' },
  ]);
  assert.deepEqual([lista.length, await cuantosDadosDeBaja(gimnasio)], [antes + 2, antes + 2]);
  assert.deepEqual([await dadosDeBaja(otro), await cuantosDadosDeBaja(otro)], [[], 0]);
});

test('si crea otro con el correo de uno dado de baja, dice quién es y no lo repite', async () => {
  const cookie = await ingresar(admin.email);
  const probar = async (ruta, cambios) => {
    const { estado, datos } = await llamar(ruta, { cookie, datos: { nombre: 'Alberto', apellido: 'Prueba', correo: correo.toUpperCase() }, ...cambios });
    return [estado, datos];
  };
  const deBaja = [409, { error: 'de_baja', detalle: { id: beto, nombre: 'Beto', apellido: 'Prueba' } }];
  const conEseCorreo = async () => (await db.query('select id from socios where email = $1 and gimnasio_id = $2', [correo, gimnasio.id])).rows;

  assert.deepEqual(await probar(crear), [409, { error: 'repetido' }]);
  await darDeBaja(gimnasio, admin.id, beto);
  assert.deepEqual(await probar(crear), deBaja);
  const zoe = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Zoe', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  assert.deepEqual(await probar(editar, { id: zoe }), deBaja); // tampoco se lo puede poner a otro
  assert.deepEqual(await conEseCorreo(), [{ id: beto }]);
  await darDeAlta(gimnasio, admin.id, beto);
  assert.deepEqual(await probar(crear), [409, { error: 'repetido' }]);
});

test('en otro gimnasio ese correo está libre, y de la baja no se entera', async () => {
  await darDeBaja(gimnasio, admin.id, beto);
  assert.ok((await crearSocio(otro, (await personal('admin', otro)).id, { nombre: 'Beto', apellido: 'Prueba', correo })).id);
});
