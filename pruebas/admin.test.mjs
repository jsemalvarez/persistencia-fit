// Prueba la entrada del admin y del instructor de un gimnasio, y cómo el admin ve, crea y edita a sus socios y a su equipo, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { agregar, alTerminar, db, dia, gimnasio, otro } from './ayuda.mjs';

process.env.DOMINIO = 'localhost';
process.env.CORREO = 'consola';

const { POST: pedir } = await import('@/app/api/ingreso/codigo/route');
const { POST: entrar } = await import('@/app/api/ingreso/entrar/route');
const { GET: sesion } = await import('@/app/api/ingreso/sesion/route');
const { POST: crear } = await import('@/app/api/socios/route');
const { PUT: editar } = await import('@/app/api/socios/[id]/route');
const { PUT: cargarIngreso, DELETE: quitarIngreso } = await import('@/app/api/socios/[id]/ingresos/[dia]/route');
const { POST: cargarRutina, PUT: corregirRutina } = await import('@/app/api/socios/[id]/rutina/route');
const { POST: sumarEjercicio } = await import('@/app/api/ejercicios/route');
const { PUT: corregirEjercicio } = await import('@/app/api/ejercicios/[id]/route');
const { POST: empezar } = await import('@/app/api/entrenamiento/route');
const { POST: hacerSerie, DELETE: deshacerSerie } = await import('@/app/api/entrenamiento/series/route');
const { GET: novedades } = await import('@/app/api/entrenamiento/[ejercicio]/route');
const { POST: descansar } = await import('@/app/api/entrenamiento/descanso/route');
const { POST: pasar } = await import('@/app/api/entrenamiento/pasar/route');
const { POST: terminar } = await import('@/app/api/entrenamiento/terminar/route');
const { GET: pase } = await import('@/app/api/pase/route');
const { PUT: elegirColor } = await import('@/app/api/perfil/color/route');
const { POST: autorizarEntrada } = await import('@/app/api/dispositivos/route');
const { DELETE: quitarEntrada } = await import('@/app/api/dispositivos/[id]/route');
const { POST: leerEnLaEntrada } = await import('@/app/api/entrada/route');
const { GET: sala } = await import('@/app/api/sala/route');
const { POST: hablamos } = await import('@/app/api/sala/hablamos/route');
const { PUT: corregirSerie } = await import('@/app/api/sala/series/[id]/route');
const { PUT: ajustarCarga } = await import('@/app/api/sala/carga/route');
const { GET: reemplazos, PUT: cambiarEjercicio } = await import('@/app/api/sala/ejercicio/route');
const { POST: sumar } = await import('@/app/api/equipo/route');
const { PUT: editarEquipo } = await import('@/app/api/equipo/[id]/route');
const { POST: crearPlan } = await import('@/app/api/planes/route');
const { PUT: editarPlan } = await import('@/app/api/planes/[id]/route');
const { POST: cargarCuota } = await import('@/app/api/socios/[id]/cuotas/route');
const { DELETE: quitarCuota } = await import('@/app/api/socios/[id]/cuotas/[cuota]/route');
const { resumir } = await import('@/servidor/autenticacion');
const { cargarRutina: cargarRutinaDe, rutinaCargada } = await import('@/servidor/armar-rutina');
const { catalogoDeEjercicios } = await import('@/servidor/ejercicios');
const { delEquipo, equipoDelGimnasio, editarDelEquipo } = await import('@/servidor/equipo');
const { leerPase, paseDelSocio } = await import('@/servidor/pase');
const { cuotaDelSocio } = await import('@/servidor/cuota');
const { pagosDelSocio } = await import('@/servidor/pagos');
const { crearPlan: guardarPlan, planesDelGimnasio } = await import('@/servidor/planes');
const { crearSocio, editarSocio, socioDelGimnasio, sociosDelGimnasio } = await import('@/servidor/socios');

const dominio = `${gimnasio.nombre}.example.com`;
const consola = mock.method(console, 'log', () => {});
let carla; // un correo nuevo en cada prueba, porque hay que esperar un minuto entre un código y el siguiente
let numero = 0;

beforeEach(async () => {
  numero += 1;
  carla = `carla${numero}@${dominio}`;
  // Si quedara uno leyendo pases, al empezar a entrenar se le avisaría al socio que no entró.
  await db.query('update dispositivos set quitado_en = now() where gimnasio_id = $1 and quitado_en is null', [gimnasio.id]);
});
alTerminar.push(async () => {
  const correos = Array.from({ length: numero }, (_, i) => [`carla${i + 1}@${dominio}`, `nora${i + 1}@${dominio}`]).flat();
  const claves = [gimnasio, otro].flatMap(({ id }) => [`conexion ${id} ${dominio}`, ...correos.map((c) => `codigo ${id} ${c}`)]);
  await db.query('delete from intentos where clave = any($1)', [claves.map(resumir)]);
  await db.query('delete from usuarios where "email" like $1', [`%@${dominio}`]);
  await db.query('delete from usuario_codigos where "identifier" like $1', [`%@${dominio}`]);
});

const agregarStaff = (rol = 'admin', donde = gimnasio) =>
  agregar('staff', { gimnasio_id: donde.id, rol, nombre: 'Carla', apellido: 'Prueba', email: carla });
const agregarSocio = (datos = {}, donde = gimnasio) =>
  agregar('socios', { gimnasio_id: donde.id, nombre: 'Carla', apellido: 'Socia', email: carla, color: 'verde', fecha_alta: '2026-01-01', ...datos });

async function llamar(ruta, { datos, cookie, lugar = gimnasio.nombre, id, cuando, cuota, busca = '' } = {}) {
  const host = `${lugar}.localhost:3100`;
  const headers = new Headers({ host, 'x-forwarded-for': dominio });
  if (cookie) headers.set('cookie', cookie);
  const pedido = new Request(`http://${host}/${busca}`, datos ? { method: 'POST', headers, body: JSON.stringify(datos) } : { headers });
  const respuesta = await ruta(pedido, { params: Promise.resolve({ id, ejercicio: id, dia: cuando, cuota }) });
  const cookies = respuesta.headers.getSetCookie();
  return { estado: respuesta.status, datos: await respuesta.json(), cookies, cookie: cookies.map((c) => c.split(';')[0]).join('; ') };
}

async function ingresar(lugar) {
  assert.equal((await llamar(pedir, { datos: { correo: carla }, lugar })).estado, 200);
  const codigo = consola.mock.calls.at(-1).arguments[0].match(/código es (\d{6})/)[1];
  const entrada = await llamar(entrar, { datos: { correo: carla, codigo }, lugar });
  assert.equal(entrada.estado, 200);
  return entrada.cookie;
}

test('el admin entra por la dirección de su gimnasio, y en otro no es nadie', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  const quien = await llamar(sesion, { cookie });
  assert.deepEqual([quien.estado, quien.datos], [200, { rol: 'admin', nombre: 'Carla', color: 'azul' }]);
  assert.equal((await llamar(sesion, { cookie, lugar: otro.nombre })).estado, 401);
  assert.equal((await llamar(sesion, { cookie, lugar: 'admin' })).estado, 401); // el panel de la plataforma
  assert.deepEqual((await llamar(pedir, { datos: { correo: carla }, lugar: otro.nombre })).datos, { error: 'desconocido' });
});

test('quien es admin y también socio entra como admin', async () => {
  await agregarSocio();
  await agregarStaff();
  assert.equal((await llamar(sesion, { cookie: await ingresar() })).datos.rol, 'admin');
});

test('el admin de un gimnasio puede ser socio de otro', async () => {
  await agregarStaff();
  await agregarSocio({}, otro);
  assert.equal((await llamar(sesion, { cookie: await ingresar(otro.nombre), lugar: otro.nombre })).datos.rol, 'socio');
});

test('si el correo del admin pasa a un socio, ese correo deja de abrir el panel', async () => {
  const admin = await agregarStaff();
  const { rows } = await db.query(`insert into usuarios ("name", "email", "emailVerified") values ('Carla', $1, true) returning id`, [carla]);
  await db.query('update staff set usuario_id = $1, email = $2 where id = $3', [rows[0].id, `otra@${dominio}`, admin]); // ya había entrado
  await agregarSocio();
  assert.equal((await llamar(sesion, { cookie: await ingresar() })).datos.rol, 'socio');
});

test('el instructor entra con su correo, aunque también sea socio, y no puede crear ni editar', async () => {
  await agregarStaff('instructor');
  const socio = await agregarSocio();
  const cookie = await ingresar();
  assert.deepEqual((await llamar(sesion, { cookie })).datos, { rol: 'instructor', nombre: 'Carla', color: 'azul' });
  for (const [ruta, id] of [[crear], [editar, socio], [sumar], [editarEquipo, await agregarOtro('admin')]]) {
    const { estado, datos } = await llamar(ruta, { datos: { ...socioNuevo(), rol: 'admin' }, cookie, id });
    assert.deepEqual([estado, datos], [403, { error: 'permiso' }]);
  }
});

test('por ahora recepción no entra: todavía no tiene su pantalla', async () => {
  await agregarStaff('recepcion');
  assert.equal((await llamar(pedir, { datos: { correo: carla } })).estado, 404);
});

test('la lista trae los socios de su gimnasio, por apellido', async () => {
  await db.query('delete from socios where gimnasio_id = $1', [gimnasio.id]);
  assert.deepEqual(await sociosDelGimnasio(gimnasio), []);
  await agregarSocio({ nombre: 'Zoe', apellido: 'Álvarez', email: null });
  await agregarSocio({ nombre: 'Beto', apellido: 'Zárate', email: null });
  await agregarSocio({ nombre: 'Ana', apellido: 'Álvarez' });
  await agregarSocio({ nombre: 'Ajeno' }, otro);
  assert.deepEqual(
    (await sociosDelGimnasio(gimnasio)).map(({ apellido, nombre, correo }) => [apellido, nombre, correo]),
    [['Álvarez', 'Ana', carla], ['Álvarez', 'Zoe', null], ['Zárate', 'Beto', null]],
  );
});

const socioNuevo = () => ({ nombre: ' Nora ', apellido: 'De  la Fuente', correo: ` Nora${numero}@${dominio}`.toUpperCase() });
const nora = () => `nora${numero}@${dominio}`;

test('el admin crea un socio, que queda dado de alta hoy y ya puede entrar', async () => {
  await agregarStaff();
  const { estado, datos } = await llamar(crear, { datos: socioNuevo(), cookie: await ingresar() });
  assert.equal(estado, 201);
  assert.deepEqual(await socioDelGimnasio(gimnasio, datos.id), { id: datos.id, nombre: 'Nora', apellido: 'De la Fuente', correo: nora() });
  const { rows } = await db.query('select fecha_alta::text as alta, color from socios where id = $1', [datos.id]);
  assert.deepEqual(rows[0], { alta: dia(0), color: 'azul' });
  carla = nora();
  assert.deepEqual((await llamar(sesion, { cookie: await ingresar() })).datos, { rol: 'socio', nombre: 'Nora', color: 'azul' });
});

test('el admin corrige los datos de un socio', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  const { id } = (await llamar(crear, { datos: { ...socioNuevo(), correo: '' }, cookie })).datos;
  assert.equal((await socioDelGimnasio(gimnasio, id)).correo, null);
  assert.equal((await llamar(editar, { datos: { nombre: 'Norma', apellido: 'Paz', correo: nora() }, cookie, id })).estado, 200);
  assert.deepEqual(await socioDelGimnasio(gimnasio, id), { id, nombre: 'Norma', apellido: 'Paz', correo: nora() });
});

test('si le cambian el correo, la sesión del socio deja de servir; si le cambian el nombre, no', async () => {
  const id = await agregarSocio();
  const delSocio = await ingresar();
  const admin = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'admin', nombre: 'Jefa', apellido: 'Prueba', email: `jefa@${dominio}` });
  await editarSocio(gimnasio, admin, id, { nombre: 'Clara', apellido: 'Socia', correo: carla });
  assert.equal((await llamar(sesion, { cookie: delSocio })).datos.nombre, 'Clara');
  await editarSocio(gimnasio, admin, id, { nombre: 'Clara', apellido: 'Socia', correo: nora() });
  assert.equal((await llamar(sesion, { cookie: delSocio })).estado, 401);
});

test('un correo no se repite en el gimnasio, ni al crear ni al editar; en otro sí', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  await agregarSocio({ email: nora() });
  const id = await agregarSocio({ email: null });
  for (const [ruta, estado] of [[crear, 409], [editar, 409]]) {
    const respuesta = await llamar(ruta, { datos: socioNuevo(), cookie, id });
    assert.deepEqual([respuesta.estado, respuesta.datos], [estado, { error: 'repetido' }]);
  }
  const jefe = await agregar('staff', { gimnasio_id: otro.id, rol: 'admin', nombre: 'Jefe', apellido: 'Prueba', email: `jefe@${dominio}` });
  assert.ok((await crearSocio(otro, jefe, { nombre: 'Nora', apellido: 'Prueba', correo: nora() })).id);
});

test('con datos que faltan o están mal no guarda nada', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  const id = await agregarSocio({ email: null });
  const antes = await sociosDelGimnasio(gimnasio);
  for (const mal of [{ nombre: ' ' }, { apellido: 7 }, { correo: 'nora' }, { nombre: 'a'.repeat(81) }]) {
    for (const ruta of [crear, editar]) {
      assert.equal((await llamar(ruta, { datos: { ...socioNuevo(), ...mal }, cookie, id })).estado, 400, JSON.stringify(mal));
    }
  }
  assert.deepEqual(await sociosDelGimnasio(gimnasio), antes);
});

test('no edita un socio de otro gimnasio, ni uno que no existe', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  const ajeno = await agregarSocio({ nombre: 'Ajeno' }, otro);
  for (const id of [ajeno, '00000000-0000-0000-0000-000000000000', 'nada']) {
    assert.equal((await llamar(editar, { datos: socioNuevo(), cookie, id })).estado, 404, id);
    assert.equal(await socioDelGimnasio(gimnasio, id), null);
  }
  assert.equal((await socioDelGimnasio(otro, ajeno)).nombre, 'Ajeno');
});

test('un socio no puede crear ni editar, y sin entrar tampoco', async () => {
  const id = await agregarSocio();
  const cookie = await ingresar();
  for (const ruta of [crear, editar]) {
    assert.equal((await llamar(ruta, { datos: socioNuevo(), id })).estado, 401);
    assert.equal((await llamar(ruta, { datos: socioNuevo(), cookie, id })).estado, 403);
    assert.equal((await llamar(ruta, { datos: socioNuevo(), cookie, id, lugar: 'admin' })).estado, 404);
  }
  assert.equal((await socioDelGimnasio(gimnasio, id)).nombre, 'Carla');
});

const pablo = (datos = {}) => ({ nombre: ' Pablo ', apellido: 'De  la Fuente', correo: ` ${nora()}`.toUpperCase(), rol: 'instructor', ...datos });
const agregarOtro = (rol, datos = {}) =>
  agregar('staff', { gimnasio_id: gimnasio.id, rol, nombre: 'Pablo', apellido: 'Prueba', email: nora(), ...datos });

test('el admin suma a otro admin, que entra al panel con su correo', async () => {
  await agregarStaff();
  const { estado, datos } = await llamar(sumar, { datos: pablo({ rol: 'admin' }), cookie: await ingresar() });
  assert.equal(estado, 201);
  assert.deepEqual(await delEquipo(gimnasio, datos.id), { id: datos.id, rol: 'admin', nombre: 'Pablo', apellido: 'De la Fuente', correo: nora() });
  carla = nora();
  assert.equal((await llamar(sesion, { cookie: await ingresar() })).datos.rol, 'admin');
});

test('la lista del equipo tiene primero a los admins, y no a los de otro gimnasio', async () => {
  await db.query('delete from staff where gimnasio_id = $1', [gimnasio.id]); // los de las pruebas anteriores
  await agregarOtro('instructor', { apellido: 'Abad' });
  await agregarStaff();
  await agregarStaff('admin', otro);
  assert.deepEqual(
    (await equipoDelGimnasio(gimnasio)).map(({ rol, apellido }) => [rol, apellido]),
    [['admin', 'Prueba'], ['instructor', 'Abad']],
  );
});

test('un admin que pasa a instructor deja de manejar el gimnasio, y si le cambian el correo se le cierra la sesión', async () => {
  const jefa = await agregarOtro('admin');
  const id = await agregarStaff();
  const cookie = await ingresar();
  const datos = { nombre: 'Carla', apellido: 'Prueba', correo: carla, rol: 'instructor' };
  assert.deepEqual(await editarDelEquipo(gimnasio, jefa, id, datos), { id });
  assert.equal((await llamar(sesion, { cookie })).datos.rol, 'instructor');
  assert.equal((await llamar(sumar, { datos: pablo(), cookie })).estado, 403);
  await editarDelEquipo(gimnasio, jefa, id, { ...datos, rol: 'admin' });
  assert.equal((await llamar(sesion, { cookie })).datos.rol, 'admin');
  await editarDelEquipo(gimnasio, jefa, id, { ...datos, rol: 'admin', correo: `otra@${dominio}` });
  assert.equal((await llamar(sesion, { cookie })).estado, 401);
});

test('nadie se cambia a sí mismo el correo ni el rol, pero sí el nombre', async () => {
  const id = await agregarStaff();
  const cookie = await ingresar();
  const suyos = { nombre: 'Carla', apellido: 'Prueba', correo: carla, rol: 'admin' };
  for (const cambio of [{ rol: 'instructor' }, { correo: nora() }]) {
    const { estado, datos } = await llamar(editarEquipo, { datos: { ...suyos, ...cambio }, cookie, id });
    assert.deepEqual([estado, datos], [403, { error: 'a_si_mismo' }]);
  }
  assert.equal((await llamar(editarEquipo, { datos: { ...suyos, nombre: 'Clara' }, cookie, id })).estado, 200);
  assert.deepEqual(await delEquipo(gimnasio, id), { id, ...suyos, nombre: 'Clara' });
});

test('dos admins que se sacan a la vez no dejan al gimnasio sin ninguno', async () => {
  const [una, uno] = [await agregarStaff(), await agregarOtro('admin')];
  const sacar = (quien, a, correo) => editarDelEquipo(gimnasio, quien, a, { nombre: 'X', apellido: 'X', correo, rol: 'instructor' });
  const resultados = await Promise.allSettled([sacar(una, uno, nora()), sacar(uno, una, carla)]);
  assert.deepEqual(resultados.map(({ status }) => status).sort(), ['fulfilled', 'rejected']);
  const { rows } = await db.query(`select count(*)::int as admins from staff where id = any($1) and rol = 'admin'`, [[una, uno]]);
  assert.equal(rows[0].admins, 1);
});

test('en el equipo un correo no se repite, y con datos que faltan o están mal no guarda nada', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  const id = await agregarOtro('instructor');
  for (const [ruta, correo] of [[sumar, nora()], [editarEquipo, carla]]) {
    const respuesta = await llamar(ruta, { datos: pablo({ correo }), cookie, id });
    assert.deepEqual([respuesta.estado, respuesta.datos], [409, { error: 'repetido' }]);
  }
  const antes = await equipoDelGimnasio(gimnasio);
  for (const mal of [{ nombre: ' ' }, { apellido: 7 }, { correo: '' }, { correo: 'pablo' }, { rol: '' }, { rol: 'recepcion' }, { rol: 'toString' }]) {
    for (const ruta of [sumar, editarEquipo]) {
      assert.equal((await llamar(ruta, { datos: pablo(mal), cookie, id })).estado, 400, JSON.stringify(mal));
    }
  }
  assert.deepEqual(await equipoDelGimnasio(gimnasio), antes);
});

test('no edita al equipo de otro gimnasio, y un socio no puede tocar el del suyo', async () => {
  const ajeno = await agregarStaff('admin', otro);
  await agregarSocio();
  const delSocio = await ingresar();
  for (const [ruta, id] of [[sumar], [editarEquipo, await agregarOtro('admin')]]) {
    assert.equal((await llamar(ruta, { datos: pablo(), id })).estado, 401);
    assert.equal((await llamar(ruta, { datos: pablo(), cookie: delSocio, id })).estado, 403);
    assert.equal((await llamar(ruta, { datos: pablo(), cookie: delSocio, id, lugar: 'admin' })).estado, 404);
  }
  const jefa = await agregarOtro('admin', { email: `jefa${numero}@${dominio}` });
  for (const id of [ajeno, '00000000-0000-0000-0000-000000000000', 'nada']) {
    assert.deepEqual(await editarDelEquipo(gimnasio, jefa, id, pablo({ correo: `nadie@${dominio}` })), { error: 'no_existe' }, id);
    assert.equal(await delEquipo(gimnasio, id), null);
  }
  assert.equal((await delEquipo(otro, ajeno)).nombre, 'Carla');
});

const mensual = (cambios) => ({ nombre: 'Mensual', precio: '40.000', vencimiento: 'mes_desde_alta', estado: 'activo', ...cambios });

test('el admin crea y corrige los planes, y con datos que faltan o están mal no guarda nada', async () => {
  await agregarStaff();
  const cookie = await ingresar();
  const { estado, datos: { id } } = await llamar(crearPlan, { datos: mensual(), cookie });
  assert.equal(estado, 201);
  const mandar = async (ruta, datos, cual = id) => {
    const respuesta = await llamar(ruta, { datos, cookie, id: cual });
    return [respuesta.estado, respuesta.datos.error];
  };
  assert.deepEqual(await mandar(editarPlan, mensual({ precio: '$ 45.000' })), [200, undefined]);
  assert.deepEqual(await mandar(editarPlan, mensual({ nombre: 'Otro' }), 'nada'), [404, 'no_existe']);
  assert.deepEqual(await mandar(crearPlan, mensual({ nombre: 'mensual' })), [409, 'repetido']);
  for (const mal of [{ nombre: ' ' }, { precio: 40000 }, { precio: '40.5' }, { vencimiento: 'nunca' }, { estado: undefined }]) {
    for (const ruta of [crearPlan, editarPlan]) assert.deepEqual(await mandar(ruta, mensual(mal)), [400, 'datos'], JSON.stringify(mal));
  }
  assert.deepEqual(await planesDelGimnasio(gimnasio), [{ id, nombre: 'Mensual', precio: 45000, vencimiento: 'mes_desde_alta', activo: true }]);
});

test('un instructor o un socio no pueden tocar los planes', async () => {
  await agregarStaff('instructor');
  const cookies = [await ingresar()];
  carla = `nora${numero}@${dominio}`;
  await agregarSocio();
  cookies.push(await ingresar());
  const antes = await planesDelGimnasio(gimnasio);
  for (const ruta of [crearPlan, editarPlan]) {
    const pedido = { datos: mensual({ nombre: 'Otro' }), id: antes[0]?.id };
    for (const cookie of cookies) assert.deepEqual((await llamar(ruta, { ...pedido, cookie })).datos, { error: 'permiso' });
    assert.equal((await llamar(ruta, pedido)).estado, 401);
    assert.equal((await llamar(ruta, { ...pedido, cookie: cookies[0], lugar: 'admin' })).estado, 404);
  }
  assert.deepEqual(await planesDelGimnasio(gimnasio), antes);
});

test('el admin le carga la cuota a un socio, que la ve al día; el instructor y el socio no pueden', async () => {
  const jefa = await agregarStaff();
  const cookie = await ingresar();
  const { id: plan } = await guardarPlan(gimnasio, jefa, mensual({ nombre: `Plan ${numero}` }));
  const socia = await agregarSocio({ email: null });
  const cuota = (cambios) => ({ plan, precio: '40.000', medio: 'efectivo', desde: dia(0), ...cambios });
  const cargar = async (datos, opciones) => {
    const { estado, datos: dijo } = await llamar(cargarCuota, { datos, cookie, id: socia, ...opciones });
    return [estado, dijo.error];
  };
  for (const mal of [{ precio: 40000 }, { medio: undefined }, { desde: undefined }]) assert.deepEqual(await cargar(cuota(mal)), [400, 'datos'], JSON.stringify(mal));
  assert.deepEqual(await cargar(cuota({ plan: undefined })), [400, 'datos']);
  assert.deepEqual(await cargar(cuota({ plan: 'nada' })), [409, 'plan']);
  assert.deepEqual(await cargar(cuota(), { id: 'nada' }), [404, 'no_existe']);
  assert.deepEqual(await cargar(cuota(), { cookie: '' }), [401, 'sesion']);
  assert.equal(await cuotaDelSocio(gimnasio, socia), null);

  const { estado, datos } = await llamar(cargarCuota, { datos: cuota(), cookie, id: socia });
  assert.equal(estado, 201);
  assert.equal((await cuotaDelSocio(gimnasio, socia)).fecha, datos.hasta);
  assert.deepEqual(await cargar(cuota()), [409, 'encimada']); // tocó dos veces

  await db.query(`update staff set rol = 'instructor' where id = $1`, [jefa]);
  assert.deepEqual(await cargar(cuota({ desde: datos.hasta })), [403, 'permiso']);
  carla = `nora${numero}@${dominio}`;
  await agregarSocio();
  assert.deepEqual(await cargar(cuota({ desde: datos.hasta }), { cookie: await ingresar() }), [403, 'permiso']);
});

test('el admin quita una cuota mal cargada; el instructor y el socio no pueden', async () => {
  const jefa = await agregarStaff();
  const cookie = await ingresar();
  const { id: plan } = await guardarPlan(gimnasio, jefa, mensual({ nombre: `Plan ${numero}` }));
  const socia = await agregarSocio({ email: null });
  const cargar = async (desde) => {
    const { datos } = await llamar(cargarCuota, { datos: { plan, precio: '40.000', medio: 'efectivo', desde }, cookie, id: socia });
    return [datos.hasta, (await pagosDelSocio(gimnasio, socia)).ultima.id];
  };
  const quitar = async (cuota, opciones) => {
    const { estado, datos } = await llamar(quitarCuota, { cookie, id: socia, cuota, ...opciones });
    return [estado, datos.error];
  };
  const [hasta, primera] = await cargar(dia(0));
  const [, segunda] = await cargar(hasta);
  assert.deepEqual(await quitar(primera), [409, 'no_es_la_ultima']);
  assert.deepEqual(await quitar('nada'), [404, 'no_existe']);
  assert.deepEqual(await quitar(segunda, { id: 'nada' }), [404, 'no_existe']);
  assert.deepEqual(await quitar(segunda, { cookie: '' }), [401, 'sesion']);
  assert.deepEqual(await quitar(segunda), [200, undefined]);
  assert.deepEqual(await quitar(segunda), [404, 'no_existe']); // tocó dos veces
  assert.equal((await cuotaDelSocio(gimnasio, socia)).fecha, hasta);

  await db.query(`update staff set rol = 'instructor' where id = $1`, [jefa]);
  assert.deepEqual(await quitar(primera), [403, 'permiso']);
  carla = `nora${numero}@${dominio}`;
  await agregarSocio();
  assert.deepEqual(await quitar(primera, { cookie: await ingresar() }), [403, 'permiso']);
});

const rutina = async (cambios = {}) => {
  const { rows } = await db.query('select id from ejercicios where gimnasio_id is null limit 1');
  return { dias: [{ nombre: 'Piernas', ejercicios: [{ ejercicio: rows[0].id, series: 4, repsMin: 8, ...cambios }] }] };
};

for (const rol of ['admin', 'instructor']) {
  test(`${rol === 'admin' ? 'el admin' : 'el instructor'} le carga la rutina a un socio`, async () => {
    await agregarStaff(rol);
    const id = await agregarSocio({ email: null });
    const cookie = await ingresar();
    const cargada = await llamar(cargarRutina, { datos: await rutina(), cookie, id });
    assert.equal(cargada.estado, 201);
    const { dias } = await rutina({ distintas: [{ repsMin: 10, peso: 20 }, { repsMin: 8, peso: 25 }] });
    const corregida = await llamar(corregirRutina, { datos: { rutina: cargada.datos.id, dias: [{ ...dias[0], nombre: 'Tren inferior' }] }, cookie, id });
    assert.deepEqual([corregida.estado, corregida.datos], [200, cargada.datos]);
    const [dia] = (await rutinaCargada(gimnasio, id)).dias;
    assert.equal(dia.nombre, 'Tren inferior');
    assert.deepEqual(dia.ejercicios[0].series, [{ min: 10, max: 10, peso: 20 }, { min: 8, max: 8, peso: 25 }]);
  });
}

test('la API no corrige una rutina que el socio ya no usa, y dice por qué', async () => {
  await agregarStaff('instructor');
  const cookie = await ingresar();
  const id = await agregarSocio({ email: null });
  const datos = await rutina();
  const vieja = (await llamar(cargarRutina, { datos, cookie, id })).datos.id;
  const nueva = (await llamar(cargarRutina, { datos, cookie, id })).datos.id;
  const probar = async (cambios) => {
    const respuesta = await llamar(corregirRutina, { datos: { rutina: nueva, ...datos, ...cambios }, cookie, id });
    return [respuesta.estado, respuesta.datos.error];
  };
  assert.deepEqual(await probar({ rutina: vieja }), [409, 'otra_rutina']);
  for (const mal of [{ rutina: undefined }, { rutina: 7 }, { dias: [] }, await rutina({ series: 0 })]) assert.deepEqual(await probar(mal), [400, 'datos']);
  assert.deepEqual(await probar(await rutina({ ejercicio: '00000000-0000-0000-0000-000000000000' })), [409, 'ejercicio']);
  assert.deepEqual(await probar({}), [200, undefined]);
});

const saltos = (cambios = {}) => ({ nombre: ' Saltos  al cajón ', principal: 'cuadriceps', secundarios: ['gluteos', 'gemelos'], ...cambios });
const propios = async (donde = gimnasio) => (await catalogoDeEjercicios(donde)).filter(({ propio }) => propio);

test('el instructor suma y corrige ejercicios de su gimnasio, y en otro no se ven', async () => {
  await agregarStaff('instructor');
  const cookie = await ingresar();
  const { estado, datos: { id } } = await llamar(sumarEjercicio, { datos: saltos(), cookie });
  assert.equal(estado, 201);
  const guardado = { id, propio: true, nombre: 'Saltos al cajón', principal: 'cuadriceps', secundarios: ['gluteos', 'gemelos'] };
  assert.deepEqual(await propios(), [guardado]);
  assert.deepEqual(await propios(otro), []);
  const { rows } = await db.query('select id from ejercicios where gimnasio_id is null');
  const ids = (await catalogoDeEjercicios(gimnasio)).map((ejercicio) => ejercicio.id);
  assert.ok(rows.length > 0 && rows.every((comun) => ids.includes(comun.id)));

  // El principal no va también como apoyo.
  const corregido = await llamar(corregirEjercicio, { datos: saltos({ nombre: 'saltos al cajon', principal: 'gemelos' }), cookie, id });
  assert.deepEqual([corregido.estado, corregido.datos], [200, { id }]);
  assert.deepEqual(await propios(), [{ ...guardado, nombre: 'saltos al cajon', principal: 'gemelos', secundarios: ['gluteos'] }]);
  await db.query('delete from ejercicios where id = $1', [id]);
});

test('la API de ejercicios dice qué salió mal, y no guarda nada', async () => {
  await agregarStaff('instructor');
  const cookie = await ingresar();
  const { rows: [comun] } = await db.query('select id, nombre from ejercicios where gimnasio_id is null order by nombre limit 1');
  const ajeno = await agregar('ejercicios', { gimnasio_id: otro.id, nombre: 'Saltos al cajón', musculo_principal: 'pecho' });
  const probar = async (ruta, datos, id) => {
    const respuesta = await llamar(ruta, { datos, cookie, id });
    return [respuesta.estado, respuesta.datos.error];
  };
  for (const mal of [null, 'x', {}, saltos({ nombre: ' ' }), saltos({ nombre: 'x'.repeat(81) }), saltos({ nombre: 7 }), saltos({ principal: '' }), saltos({ principal: 'toString' }), saltos({ secundarios: ['nada'] })]) {
    assert.deepEqual(await probar(sumarEjercicio, mal ?? 'null'), [400, 'datos'], JSON.stringify(mal));
  }
  assert.deepEqual(await probar(sumarEjercicio, saltos({ nombre: comun.nombre.toUpperCase() })), [409, 'repetido']);
  for (const id of [comun.id, ajeno, '00000000-0000-0000-0000-000000000000', 'nada']) assert.deepEqual(await probar(corregirEjercicio, saltos(), id), [404, 'no_existe']);
  assert.deepEqual(await propios(), []);

  assert.deepEqual(await probar(sumarEjercicio, saltos()), [201, undefined]); // que otro gimnasio lo tenga no molesta
  for (const nombre of ['Saltos al cajón', 'SALTOS AL CAJON']) assert.deepEqual(await probar(sumarEjercicio, saltos({ nombre })), [409, 'repetido']);
  await db.query('delete from ejercicios where gimnasio_id = any($1)', [[gimnasio.id, otro.id]]);
});

test('la API de rutinas dice qué salió mal, y no guarda nada', async () => {
  await agregarStaff('instructor');
  const cookie = await ingresar();
  const id = await agregarSocio({ email: null });
  const probar = async (datos, cual = id) => {
    const respuesta = await llamar(cargarRutina, { datos, cookie, id: cual });
    return [respuesta.estado, respuesta.datos.error];
  };
  for (const mal of [null, 'x', {}, { dias: [] }, await rutina({ series: 0 })]) assert.deepEqual(await probar(mal ?? 'null'), [400, 'datos']);
  assert.deepEqual(await probar(await rutina({ ejercicio: '00000000-0000-0000-0000-000000000000' })), [409, 'ejercicio']);
  assert.deepEqual(await probar(await rutina(), await agregarSocio({}, otro)), [404, 'no_existe']);
  assert.equal(await rutinaCargada(gimnasio, id), null);
});

test('un socio no toca su propia rutina ni los ejercicios, y sin entrar tampoco', async () => {
  const id = await agregarSocio();
  const cookie = await ingresar();
  const datos = { ...(await rutina()), rutina: '00000000-0000-0000-0000-000000000000', ...saltos() };
  for (const ruta of [cargarRutina, corregirRutina, sumarEjercicio, corregirEjercicio]) {
    assert.equal((await llamar(ruta, { datos, id })).estado, 401);
    assert.equal((await llamar(ruta, { datos, cookie, id })).estado, 403);
    assert.equal((await llamar(ruta, { datos, cookie, id, lugar: 'admin' })).estado, 404);
  }
  assert.equal(await rutinaCargada(gimnasio, id), null);
  assert.deepEqual(await propios(), []);
});

/** Un socio con su rutina cargada, y lo que hace falta para entrenar con ella. */
async function paraEntrenar() {
  const id = await agregarSocio();
  const profe = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'instructor', nombre: 'Diego', apellido: 'Prueba', email: `nora${numero}@${dominio}` });
  const { dias } = await rutina();
  const plan = dias.map((d) => ({ ...d, ejercicios: d.ejercicios.map((e) => ({ peso: null, distintas: null, descanso: null, nota: null, repsMax: 8, ...e })) }));
  assert.ok((await cargarRutinaDe(gimnasio, profe, id, plan)).id);
  const { rows: [{ dia }] } = await db.query('select d.id as dia from rutina_dias d join rutinas r on r.id = d.rutina_id where r.socio_id = $1', [id]);
  return { id, dia, ejercicio: dias[0].ejercicios[0].ejercicio };
}

test('el socio entrena desde la API, que dice qué salió mal', async () => {
  const { dia, ejercicio } = await paraEntrenar();
  const cookie = await ingresar();
  const probar = async (ruta, datos) => {
    const respuesta = await llamar(ruta, { datos, cookie });
    return [respuesta.estado, respuesta.datos.error];
  };
  const serie = { ejercicio, numero: 1, reps: '8', peso: '42,5' };
  assert.deepEqual(await probar(hacerSerie, serie), [409, 'cerrado']);
  assert.deepEqual(await probar(pasar, { ejercicio }), [409, 'cerrado']);
  assert.deepEqual(await probar(empezar, { dia: 'nada' }), [404, 'no_existe']);
  assert.deepEqual(await probar(empezar, { dia }), [201, undefined]);
  for (const mal of [{ reps: 0 }, { reps: 'ocho' }, { peso: 1500 }, { numero: 0 }, { numero: 'uno' }]) assert.deepEqual(await probar(hacerSerie, { ...serie, ...mal }), [400, 'datos']);
  assert.deepEqual(await probar(hacerSerie, serie), [201, undefined]);
  assert.deepEqual(await probar(hacerSerie, { ...serie, numero: 3 }), [409, 'otra_serie']);
  for (const datos of [{ ejercicio, numero: 1 }, { ejercicio: 'nada' }, {}]) assert.deepEqual(await probar(descansar, datos), [200, undefined]);
  assert.deepEqual(await probar(pasar, { ejercicio }), [200, undefined]);
  for (const datos of [{ ejercicio: 'nada' }, {}]) assert.deepEqual(await probar(pasar, datos), [409, 'ejercicio']);
  assert.deepEqual(await probar(deshacerSerie, { ejercicio, numero: 1 }), [200, undefined]);
  assert.deepEqual(await probar(terminar, {}), [200, undefined]);
});

test('si se olvidó de mostrar su pase, la app le avisa al empezar y el equipo le carga la entrada', async () => {
  const { id, dia: empuje } = await paraEntrenar();
  const comoSocio = await ingresar();
  carla = `nora${numero}@${dominio}`; // ahora entra quien le cargó la rutina
  const cookie = await ingresar();
  const probar = async (ruta, { datos = {}, quien = cookie, cual = id, cuando = 'hoy', lugar } = {}) => {
    const respuesta = await llamar(ruta, { datos, cookie: quien, id: cual, cuando, lugar });
    return [respuesta.estado, respuesta.datos.error];
  };

  const admin = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'admin', nombre: 'Carla', apellido: 'Prueba', email: `otra${numero}@${dominio}` });
  await agregar('dispositivos', { gimnasio_id: gimnasio.id, tipo: 'entrada', clave: `clave ${id}`, autorizado_por: admin });
  for (const igual of [undefined, false, 'true']) assert.deepEqual(await probar(empezar, { datos: { dia: empuje, igual }, quien: comoSocio }), [409, 'sin_entrada']);

  for (const ruta of [cargarIngreso, quitarIngreso]) {
    assert.deepEqual(await probar(ruta, { quien: '' }), [401, 'sesion']);
    assert.deepEqual(await probar(ruta, { quien: comoSocio }), [403, 'permiso']);
    assert.deepEqual(await probar(ruta, { lugar: otro.nombre }), [401, 'sesion']);
    assert.deepEqual(await probar(ruta, { cuando: 'ayer' }), [400, 'fecha']);
    assert.deepEqual(await probar(ruta, { cual: 'nada' }), [404, 'no_existe']);
  }
  assert.deepEqual(await probar(cargarIngreso, { cuando: dia(-7) }), [400, 'fecha']);
  assert.deepEqual(await probar(quitarIngreso), [404, 'no_existe']); // todavía no hay ninguna
  assert.deepEqual(await probar(cargarIngreso, { cuando: dia(-6) }), [200, undefined]);
  assert.deepEqual(await probar(cargarIngreso), [200, undefined]);
  assert.deepEqual(await probar(quitarIngreso), [200, undefined]);
  assert.deepEqual(await probar(empezar, { datos: { dia: empuje, igual: true }, quien: comoSocio }), [201, undefined]);
});

test('sin entrar no se entrena, y el equipo del gimnasio tampoco', async () => {
  const { id, dia, ejercicio } = await paraEntrenar();
  await agregarStaff('instructor'); // mismo correo: entra como instructor
  const cookie = await ingresar();
  for (const ruta of [empezar, hacerSerie, deshacerSerie, descansar, pasar, terminar]) {
    const datos = { dia, ejercicio, numero: 1, reps: 8, peso: 40 };
    assert.equal((await llamar(ruta, { datos })).estado, 401);
    assert.deepEqual((await llamar(ruta, { datos, cookie })).datos, { error: 'permiso' });
    assert.equal((await llamar(ruta, { datos, cookie, lugar: 'admin' })).estado, 404);
  }
  assert.equal((await db.query('select 1 from sesiones where socio_id = $1', [id])).rowCount, 0);
});

const alertaDe = async (id, cookie) => (await llamar(sala, { cookie })).datos.gente.find((persona) => persona.id === id).alerta;

test('el socio elige su color y la app lo toma; el equipo no tiene uno para elegir', async () => {
  await agregarSocio();
  const cookie = await ingresar();
  const elegir = async (datos, opciones) => {
    const respuesta = await llamar(elegirColor, { datos, cookie, ...opciones });
    return [respuesta.estado, respuesta.datos.error];
  };
  assert.deepEqual(await elegir({ color: 'violeta' }), [200, undefined]);
  for (const datos of [{}, { color: 'celeste' }, { color: ['rojo'] }]) assert.deepEqual(await elegir(datos), [400, 'color']);
  assert.equal((await llamar(sesion, { cookie })).datos.color, 'violeta');

  assert.deepEqual(await elegir({ color: 'rojo' }, { cookie: '' }), [401, 'sesion']);
  assert.deepEqual(await elegir({ color: 'rojo' }, { lugar: otro.nombre }), [401, 'sesion']);
  carla = `nora${numero}@${dominio}`; // ahora entra alguien del equipo
  await agregarStaff();
  assert.deepEqual(await elegir({ color: 'rojo' }, { cookie: await ingresar() }), [403, 'permiso']);
});

test('el pase es del socio que entró, y el equipo no tiene', async () => {
  const id = await agregarSocio();
  const suyo = await llamar(pase, { cookie: await ingresar() });
  assert.equal(suyo.estado, 200);
  assert.equal(leerPase(gimnasio, suyo.datos.codigo), id);

  assert.deepEqual(await llamar(pase).then(({ estado, datos }) => [estado, datos]), [401, { error: 'sesion' }]);
  assert.equal((await llamar(pase, { lugar: 'admin' })).estado, 404); // la plataforma no es un gimnasio
  carla = `nora${numero}@${dominio}`;
  await agregarStaff();
  assert.equal((await llamar(pase, { cookie: await ingresar() })).estado, 403);
});

test('el admin deja un equipo en la entrada: ahí se cierra su sesión, y solo puede leer pases', async () => {
  const id = await agregarSocio({ email: null });
  await agregarStaff();
  const cookie = await ingresar();
  const { estado, cookies } = await llamar(autorizarEntrada, { datos: {}, cookie });
  assert.equal(estado, 201);
  assert.equal((await llamar(sesion, { cookie })).estado, 401); // también si alguien guardó la cookie de antes
  const equipo = cookies.find((una) => una.startsWith('entrada='));
  assert.ok(cookies.some((una) => /^ingreso\.session_token=;/.test(una)));

  const leido = await llamar(leerEnLaEntrada, { datos: { codigo: paseDelSocio(gimnasio, id).codigo }, cookie: equipo.split(';')[0] });
  assert.deepEqual([leido.estado, leido.datos.nombre], [200, 'Carla']);
  assert.equal((await llamar(crear, { datos: socioNuevo(), cookie: equipo.split(';')[0] })).estado, 401);
});

test('un instructor o un socio no dejan un equipo en la entrada, ni quitan uno', async () => {
  await agregarStaff('instructor');
  const comoInstructor = await ingresar();
  carla = `nora${numero}@${dominio}`;
  await agregarSocio();
  for (const cookie of [comoInstructor, await ingresar()]) {
    for (const ruta of [autorizarEntrada, quitarEntrada]) {
      const { estado, datos } = await llamar(ruta, { datos: {}, cookie, id: gimnasio.id });
      assert.deepEqual([estado, datos], [403, { error: 'permiso' }]);
    }
  }
});

test('la sala la ve todo el equipo, y nadie más', async () => {
  const { id, dia, ejercicio } = await paraEntrenar();
  const comoSocio = await ingresar();
  assert.equal((await llamar(empezar, { datos: { dia }, cookie: comoSocio })).estado, 201);
  assert.equal((await llamar(hacerSerie, { datos: { ejercicio, numero: 1, reps: 8, peso: 40 }, cookie: comoSocio })).estado, 201);
  assert.deepEqual([(await llamar(sala)).estado, (await llamar(sala, { cookie: comoSocio })).datos], [401, { error: 'permiso' }]);
  carla = `nora${numero}@${dominio}`; // ahora entra quien le cargó la rutina
  const cookie = await ingresar();
  for (const rol of ['instructor', 'admin']) {
    await db.query('update staff set rol = $2 where email = $1', [carla, rol]);
    const { estado, datos } = await llamar(sala, { cookie });
    const { nombre, hechas } = datos.gente.find((persona) => persona.id === id);
    assert.deepEqual([estado, nombre, hechas, datos.ficha], [200, 'Carla', 1, null]);
    const { ficha } = (await llamar(sala, { cookie, busca: `?socio=${id}` })).datos; // tocó a Carla
    const [{ id: serie, ...marcada }] = ficha.hechas;
    assert.deepEqual([ficha.socio, ficha.hechas.length, marcada], [id, 1, { reps: 8, peso: 40, corrigio: null }]);
    const corregida = async (datos, quien = cookie, cual = serie) => {
      const { estado, datos: respuesta } = await llamar(corregirSerie, { datos, cookie: quien, id: cual });
      return [estado, respuesta.error];
    };
    assert.deepEqual(await corregida({ reps: 6, peso: '42,5' }, comoSocio), [403, 'permiso']);
    assert.deepEqual(await corregida({ reps: 6, peso: '42,5' }, ''), [401, 'sesion']);
    assert.deepEqual(await corregida({ reps: 0, peso: 40 }), [400, 'datos']);
    assert.deepEqual(await corregida({ reps: 6, peso: 40 }, cookie, id), [404, 'no_existe']); // el id es de otra cosa
    assert.deepEqual(await corregida({ reps: 6, peso: '42,5' }), [200, undefined]);
    const { hechas: despues } = (await llamar(sala, { cookie, busca: `?socio=${id}` })).datos.ficha;
    assert.deepEqual(despues, [{ id: serie, reps: 6, peso: 42.5, corrigio: 'Diego' }]);
    await db.query('update series set reps = 8, peso_kg = 40, corregida_en = null, corregida_por = null where id = $1', [serie]); // para el rol que sigue
    await db.query('update sesiones set hablado_en = null, hablado_por = null where socio_id = $1', [id]);
    assert.equal((await llamar(hablamos, { datos: { socio: id }, cookie: comoSocio })).estado, 403);
    assert.equal((await llamar(hablamos, { datos: {}, cookie })).estado, 200); // sin decir con quién, no pasa nada
    assert.deepEqual(await alertaDe(id, cookie), { dias: null, hablo: null });
    assert.equal((await llamar(hablamos, { datos: { socio: id }, cookie })).estado, 200);
    assert.deepEqual(await alertaDe(id, cookie), { dias: null, hablo: 'Diego' });
  }
  assert.equal((await llamar(sala, { cookie, lugar: otro.nombre })).estado, 401);
  assert.equal((await llamar(sala, { cookie, lugar: 'admin' })).estado, 404);
});

test('el equipo le cambia la carga o el ejercicio desde la API, y el socio se entera', async () => {
  const { id, dia, ejercicio } = await paraEntrenar();
  const comoSocio = await ingresar();
  const version = async (cual = ejercicio) => (await llamar(novedades, { id: cual, cookie: comoSocio })).datos.version;
  assert.equal(await version(), null); // todavía no entrena
  await llamar(empezar, { datos: { dia }, cookie: comoSocio });
  const antes = await version();
  assert.match(antes, /^\w{32}$/);

  carla = `nora${numero}@${dominio}`; // ahora entra quien le cargó la rutina
  const cookie = await ingresar();
  assert.equal((await llamar(novedades, { id: ejercicio, cookie })).estado, 403);
  const { sesion } = (await llamar(sala, { cookie, busca: `?socio=${id}` })).datos.ficha;
  const cual = { sesion, ejercicio };
  const probar = async (ruta, datos, quien = cookie) => {
    const { estado, datos: respuesta } = await llamar(ruta, { datos, cookie: quien });
    return [estado, respuesta.error];
  };

  const carga = { ...cual, numero: 1, peso: '42,5', siempre: false };
  for (const [quien, espera] of [['', [401, 'sesion']], [comoSocio, [403, 'permiso']]]) assert.deepEqual(await probar(ajustarCarga, carga, quien), espera);
  for (const mal of [{ peso: 0 }, { peso: 'mucho' }, { peso: 1500 }, { numero: 0 }, { numero: 'uno' }]) assert.deepEqual(await probar(ajustarCarga, { ...carga, ...mal }), [400, 'datos']);
  assert.deepEqual(await probar(ajustarCarga, { ...carga, sesion: 7 }), [404, 'no_existe']);
  assert.equal(await version(), antes);
  assert.deepEqual(await probar(ajustarCarga, carga), [200, undefined]);
  assert.notEqual(await version(), antes);
  const enSuRutina = async () => (await rutinaCargada(gimnasio, id)).dias[0].ejercicios[0];
  assert.notEqual((await enSuRutina()).series[0].peso, 42.5);
  assert.deepEqual(await probar(ajustarCarga, { ...carga, siempre: 'false' }), [200, undefined]); // solo true es para siempre
  assert.notEqual((await enSuRutina()).series[0].peso, 42.5);
  assert.deepEqual(await probar(ajustarCarga, { ...carga, siempre: true }), [200, undefined]);
  assert.equal((await enSuRutina()).series[0].peso, 42.5);

  const busca = `?${new URLSearchParams(cual)}`;
  for (const [quien, estado] of [['', 401], [comoSocio, 403]]) assert.equal((await llamar(reemplazos, { busca, cookie: quien })).estado, estado);
  assert.equal((await llamar(reemplazos, { cookie })).estado, 404);
  const { ejercicios: [{ id: nuevo }] } = (await llamar(reemplazos, { busca, cookie })).datos;
  for (const [quien, espera] of [['', [401, 'sesion']], [comoSocio, [403, 'permiso']]]) assert.deepEqual(await probar(cambiarEjercicio, { ...cual, nuevo }, quien), espera);
  assert.deepEqual(await probar(cambiarEjercicio, { ...cual, nuevo: ejercicio }), [409, 'ya_esta']);
  for (const mal of [{ nuevo: 'nada' }, { nuevo: undefined }, { sesion: id }]) assert.deepEqual(await probar(cambiarEjercicio, { ...cual, nuevo, ...mal }), [404, 'no_existe']);
  assert.deepEqual(await probar(cambiarEjercicio, { ...cual, nuevo }), [200, undefined]);
  assert.equal(await version(), await version(nuevo)); // preguntó por el de antes y ya le contesta por el nuevo
  assert.equal((await enSuRutina()).id, ejercicio);
});
