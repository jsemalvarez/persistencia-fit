// Prueba el ingreso de punta a punta contra la base local, sin navegador. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, beforeEach, mock, test } from 'node:test';
import { conectarComoAdmin, esLocal } from '../db/conexion.mjs';

if (!esLocal(process.env.DATABASE_URL_ADMIN ?? '') || !esLocal(process.env.DATABASE_URL ?? '')) {
  throw new Error('Las pruebas corren solo en la base de esta máquina.');
}
process.env.DOMINIO = 'localhost';
process.env.CORREO = 'consola';

const { POST: pedir } = await import('@/app/api/ingreso/codigo/route');
const { POST: entrar } = await import('@/app/api/ingreso/entrar/route');
const { GET: sesion } = await import('@/app/api/ingreso/sesion/route');
const { base } = await import('@/servidor/base');

const marca = randomBytes(4).toString('hex');
const A = `prueba-${marca}-a`;
const B = `prueba-${marca}-b`;
let db;
let ids;
let desde; // los intentos de esta corrida son los que siguen a este
let numero = 0;
let ana; // un correo nuevo en cada prueba, para que no se mezclen los límites
let conexion;

const consola = mock.method(console, 'log', () => {});
const errores = mock.method(console, 'error', () => {});

before(async () => {
  db = await conectarComoAdmin();
  const { rows } = await db.query(
    `insert into gimnasios (nombre, slug) values ('Gimnasio A', $1), ('Gimnasio B', $2) returning id`,
    [A, B],
  );
  ids = rows.map((fila) => fila.id);
  desde = (await db.query('select coalesce(max(id), 0) as id from intentos')).rows[0].id;
});
beforeEach(async () => {
  numero += 1;
  ana = `ana${numero}@${marca}.example.com`;
  conexion = `prueba-${marca}-${numero}`;
  consola.mock.resetCalls();
  errores.mock.resetCalls();
  await agregarSocio(ids[0], 'Ana', ana);
});
after(async () => {
  await db.query('delete from socios where gimnasio_id = any($1)', [ids]);
  await db.query('delete from gimnasios where id = any($1)', [ids]);
  await db.query('delete from usuarios where "email" like $1', [`%@${marca}.example.com`]);
  await db.query('delete from usuario_codigos where "identifier" like $1', [`%@${marca}.example.com`]);
  await db.query('delete from intentos where id > $1', [desde]);
  await db.end();
  await base.end();
});

function agregarSocio(gimnasio, nombre, email) {
  return db.query(
    `insert into socios (gimnasio_id, nombre, apellido, email, fecha_alta, color) values ($1, $2, 'Prueba', $3, '2026-01-01', 'verde')`,
    [gimnasio, nombre, email],
  );
}

async function llamar(ruta, datos, { gimnasio = A, cookie, origen } = {}) {
  const host = `${gimnasio ? `${gimnasio}.` : ''}localhost:3100`;
  const headers = new Headers({ host, 'x-forwarded-for': conexion });
  if (cookie) headers.set('cookie', cookie);
  if (origen) headers.set('origin', origen);
  const respuesta = await ruta(
    new Request(`http://${host}/`, datos ? { method: 'POST', headers, body: JSON.stringify(datos) } : { headers }),
  );
  const cookies = respuesta.headers.getSetCookie();
  return { estado: respuesta.status, datos: await respuesta.json(), cookies, cookie: cookies.map((c) => c.split(';')[0]).join('; ') };
}

const correosMandados = () => consola.mock.calls.map((llamada) => llamada.arguments[0]).filter((texto) => /código es/.test(texto));
const ultimoCodigo = () => correosMandados().at(-1).match(/código es (\d{6})/)[1];
const otroCodigo = (codigo) => (codigo === '000000' ? '111111' : '000000');
const pasan = (segundos) =>
  db.query('update intentos set en = en - make_interval(secs => $1) where id > $2', [segundos, desde]);
const enlazados = async (correo) =>
  (await db.query('select gimnasio_id from socios where email = $1 and usuario_id is not null', [correo])).rows.map((fila) => fila.gimnasio_id);

async function ingresar(correo = ana, opciones) {
  assert.equal((await llamar(pedir, { correo }, opciones)).estado, 200);
  return llamar(entrar, { correo, codigo: ultimoCodigo() }, opciones);
}

test('con el código que llega, el socio entra y la app lo reconoce', async () => {
  const pedido = await llamar(pedir, { correo: ana });
  assert.deepEqual([pedido.estado, pedido.datos], [200, { espera: 60 }]);
  assert.match(correosMandados()[0], new RegExp(`${ana}[^]*Gimnasio A: tu código es \\d{6}\\. Vence en 5 minutos`));

  const entrada = await llamar(entrar, { correo: ana, codigo: ultimoCodigo() });
  assert.deepEqual([entrada.estado, entrada.datos], [200, { ok: true }]);
  assert.match(entrada.cookies[0], /HttpOnly/i);
  assert.match(entrada.cookies[0], /SameSite=Lax/i);
  assert.match(entrada.cookies[0], /Max-Age=7776000/i); // 90 días

  const quien = await llamar(sesion, null, { cookie: entrada.cookie });
  assert.deepEqual([quien.estado, quien.datos], [200, { rol: 'socio', nombre: 'Ana', color: 'verde' }]);
  assert.deepEqual(await enlazados(ana), [ids[0]]);
});

test('el correo sirve aunque lo escriba con mayúsculas y espacios', async () => {
  assert.equal((await ingresar(`  ${ana.toUpperCase()} `)).estado, 200);
});

test('la segunda vez usa el mismo usuario', async () => {
  await ingresar();
  await pasan(61);
  assert.equal((await ingresar()).estado, 200);
  assert.equal((await db.query('select 1 from usuarios where "email" = $1', [ana])).rowCount, 1);
});

test('un correo que el gimnasio no cargó no recibe nada', async () => {
  const respuesta = await llamar(pedir, { correo: `nadie@${marca}.example.com` });
  assert.deepEqual([respuesta.estado, respuesta.datos], [404, { error: 'desconocido' }]);
  assert.equal(correosMandados().length, 0);
});

test('un socio de otro gimnasio es un desconocido', async () => {
  assert.equal((await llamar(pedir, { correo: ana }, { gimnasio: B })).estado, 404);
});

for (const correo of ['', 'ana', 'ana@', 'ana@example', 7, null]) {
  test(`no acepta como correo ${JSON.stringify(correo)}`, async () => {
    assert.deepEqual((await llamar(pedir, { correo })).datos, { error: 'incompleto' });
  });
}

test('un código equivocado no entra, y el bueno sigue sirviendo', async () => {
  await llamar(pedir, { correo: ana });
  const mal = await llamar(entrar, { correo: ana, codigo: otroCodigo(ultimoCodigo()) });
  assert.deepEqual([mal.estado, mal.datos, mal.cookies], [400, { error: 'mal' }, []]);
  assert.equal((await llamar(entrar, { correo: ana, codigo: ultimoCodigo() })).estado, 200);
});

test('a los tres errores el código deja de servir', async () => {
  await llamar(pedir, { correo: ana });
  const codigo = ultimoCodigo();
  const errados = [];
  for (let i = 0; i < 3; i += 1) errados.push((await llamar(entrar, { correo: ana, codigo: otroCodigo(codigo) })).datos.error);
  assert.deepEqual(errados, ['mal', 'mal', 'vencido']);
  assert.deepEqual((await llamar(entrar, { correo: ana, codigo })).datos, { error: 'vencido' });
});

test('un código no sirve dos veces', async () => {
  await ingresar();
  assert.deepEqual((await llamar(entrar, { correo: ana, codigo: ultimoCodigo() })).datos, { error: 'vencido' });
});

test('un código vencido no entra', async () => {
  await llamar(pedir, { correo: ana });
  await db.query(`update usuario_codigos set "expiresAt" = now() - interval '1 second' where "identifier" like $1`, [`%${ana}`]);
  assert.deepEqual((await llamar(entrar, { correo: ana, codigo: ultimoCodigo() })).datos, { error: 'vencido' });
});

test('antes del minuto no sale otro correo, y después vale solo el último', async () => {
  await llamar(pedir, { correo: ana });
  const primero = ultimoCodigo();
  await pasan(20);
  const enseguida = await llamar(pedir, { correo: ana });
  assert.equal(enseguida.estado, 200);
  assert.ok(enseguida.datos.espera > 30 && enseguida.datos.espera <= 40, `espera ${enseguida.datos.espera}`);
  assert.equal(correosMandados().length, 1);

  await pasan(41);
  assert.deepEqual((await llamar(pedir, { correo: ana })).datos, { espera: 60 });
  assert.equal(correosMandados().length, 2);
  if (primero !== ultimoCodigo()) {
    assert.deepEqual((await llamar(entrar, { correo: ana, codigo: primero })).datos, { error: 'mal' });
  }
  assert.equal((await llamar(entrar, { correo: ana, codigo: ultimoCodigo() })).estado, 200);
});

test('si ya usó el código, puede pedir otro sin esperar el minuto', async () => {
  await ingresar();
  const usado = ultimoCodigo();
  await pasan(5);
  assert.deepEqual((await llamar(pedir, { correo: ana })).datos, { espera: 60 });
  assert.equal(correosMandados().length, 2);
  if (usado !== ultimoCodigo()) assert.deepEqual((await llamar(entrar, { correo: ana, codigo: usado })).datos, { error: 'mal' });

  // El nuevo todavía no lo usó: vuelve a esperar.
  await pasan(5);
  assert.ok((await llamar(pedir, { correo: ana })).datos.espera <= 55);
  assert.equal(correosMandados().length, 2);
  assert.equal((await llamar(entrar, { correo: ana, codigo: ultimoCodigo() })).estado, 200);
});

test('los códigos que usó también cuentan para el tope de cinco por hora', async () => {
  for (let i = 0; i < 5; i += 1) assert.equal((await ingresar()).estado, 200);
  assert.deepEqual((await llamar(pedir, { correo: ana })).datos, { error: 'muchos' });
  await pasan(3600);
  assert.equal((await ingresar()).estado, 200);
});

test('dos toques a la vez mandan un solo correo', async () => {
  const respuestas = await Promise.all([1, 2, 3].map(() => llamar(pedir, { correo: ana })));
  assert.deepEqual(respuestas.map((r) => r.estado), [200, 200, 200]);
  assert.equal(correosMandados().length, 1);
});

test('no más de cinco códigos por hora', async () => {
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await llamar(pedir, { correo: ana })).estado, 200);
    await pasan(61);
  }
  assert.deepEqual((await llamar(pedir, { correo: ana })).datos, { error: 'muchos' });
  await pasan(3600);
  assert.equal((await llamar(pedir, { correo: ana })).estado, 200);
});

test('quien prueba muchos correos queda frenado, también para los que existen', async () => {
  for (let i = 0; i < 50; i += 1) await llamar(pedir, { correo: `x${i}@${marca}.example.com` });
  assert.equal((await llamar(pedir, { correo: `x@${marca}.example.com` })).estado, 429);
  assert.equal((await llamar(pedir, { correo: ana })).estado, 429);
  conexion = `otra-${marca}`;
  assert.equal((await llamar(pedir, { correo: ana })).estado, 200);
});

test('al probar códigos no se nota quién es socio', async () => {
  const socio = await llamar(entrar, { correo: ana, codigo: '123456' });
  const nadie = await llamar(entrar, { correo: `nadie@${marca}.example.com`, codigo: '123456' });
  assert.deepEqual([socio.estado, socio.datos], [nadie.estado, nadie.datos]);
});

test('si el correo no sale, avisa y deja probar de nuevo enseguida', async () => {
  process.env.CORREO = 'otro';
  try {
    const respuesta = await llamar(pedir, { correo: ana });
    assert.deepEqual([respuesta.estado, respuesta.datos], [502, { error: 'envio' }]);
    assert.equal(errores.mock.callCount(), 1);
  } finally {
    process.env.CORREO = 'consola';
  }
  assert.deepEqual((await llamar(pedir, { correo: ana })).datos, { espera: 60 });
});

test('la sesión de un gimnasio no abre otro', async () => {
  const { cookie } = await ingresar();
  assert.equal((await llamar(sesion, null, { cookie, gimnasio: B })).estado, 401);
});

test('quien es socio de dos gimnasios entra a los dos con el mismo usuario', async () => {
  await agregarSocio(ids[1], 'Ana B', ana);
  await ingresar();
  await pasan(61);
  const enB = await ingresar(ana, { gimnasio: B });
  assert.equal((await llamar(sesion, null, { cookie: enB.cookie, gimnasio: B })).datos.nombre, 'Ana B');
  assert.deepEqual((await enlazados(ana)).sort(), [...ids].sort());
  assert.equal((await db.query('select 1 from usuarios where "email" = $1', [ana])).rowCount, 1);
});

test('si el gimnasio le pasa el correo a otro socio, entra ese y no el anterior', async () => {
  const { cookie } = await ingresar();
  await db.query('update socios set email = null where email = $1', [ana]);
  await agregarSocio(ids[0], 'Beto', ana);
  await pasan(61);
  await ingresar();
  assert.equal((await llamar(sesion, null, { cookie })).datos.nombre, 'Beto');
});

test('la sesión se renueva con el uso y se corta al borrarla', async () => {
  const { cookie } = await ingresar();
  assert.deepEqual((await llamar(sesion, null, { cookie })).cookies, []); // el mismo día no hace falta
  const suya = `"userId" = (select id from usuarios where "email" = $1)`;
  await db.query(`update usuario_sesiones set "expiresAt" = now() + interval '10 days' where ${suya}`, [ana]);
  assert.match((await llamar(sesion, null, { cookie })).cookies[0], /Max-Age=7776000/i);
  const { rows } = await db.query(`select "expiresAt" > now() + interval '89 days' as larga from usuario_sesiones where ${suya}`, [ana]);
  assert.deepEqual(rows, [{ larga: true }]);
  await db.query(`delete from usuario_sesiones where ${suya}`, [ana]);
  assert.equal((await llamar(sesion, null, { cookie })).estado, 401);
});

test('una sesión inventada o tocada no entra', async () => {
  const { cookie } = await ingresar();
  assert.equal((await llamar(sesion, null)).estado, 401);
  assert.equal((await llamar(sesion, null, { cookie: 'ingreso.session_token=inventada.firma' })).estado, 401);
  assert.equal((await llamar(sesion, null, { cookie: cookie.replace(/=(.)/, (_, letra) => `=${letra === 'a' ? 'b' : 'a'}`) })).estado, 401);
});

test('en la base no quedan a la vista el código, el correo que probaron ni la conexión', async () => {
  await llamar(pedir, { correo: ana });
  const codigos = await db.query('select "value" from usuario_codigos where "identifier" like $1', [`%${ana}`]);
  assert.ok(!codigos.rows[0].value.includes(ultimoCodigo()));
  const { rows } = await db.query('select clave from intentos where id > $1', [desde]);
  assert.ok(rows.length > 0);
  assert.ok(rows.every(({ clave }) => !clave.includes('@') && !clave.includes(marca)));
});

test('un gimnasio que no existe, o una dirección sin gimnasio, no atiende', async () => {
  for (const gimnasio of [`no-${marca}`, '', `x.${A}`]) {
    assert.deepEqual((await llamar(pedir, { correo: ana }, { gimnasio })).datos, { error: 'gimnasio' });
  }
});

test('no atiende pedidos mandados desde otra página', async () => {
  assert.equal((await llamar(pedir, { correo: ana }, { origen: 'https://otra.example.com' })).estado, 403);
  assert.equal((await llamar(pedir, { correo: ana }, { origen: 'null' })).estado, 403);
  assert.equal((await llamar(pedir, { correo: ana }, { origen: `http://${A}.localhost:3100` })).estado, 200);
});
