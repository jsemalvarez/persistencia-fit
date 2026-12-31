// Prueba las tablas de la rutina, las sesiones, las cuotas, los ingresos y los avisos contra la base local. Todo lo que escribe se deshace al terminar.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { MUSCULOS_DE_PERFIL } from '@/ui/movimiento/cuerpo';
import { MOVIMIENTOS } from '@/ui/movimiento/movimientos';
import { conectarComoAdmin, esLocal } from './conexion.mjs';
import { cargarDemo } from './demo-datos.mjs';
import { cargarEjercicios } from './ejercicios-datos.mjs';

if (!esLocal(process.env.DATABASE_URL_ADMIN ?? '')) throw new Error('Las pruebas corren solo en la base de esta máquina.');

const SIN_PERMISO = '42501';
const REPETIDO = '23505';
const NO_CUMPLE = '23514';
const NO_CORRESPONDE = '23503';
const ENCIMADAS = '23P01';
const PARTES = ['rutinas', 'rutina_dias', 'rutina_ejercicios', 'rutina_series'];
const TABLAS = [...PARTES, 'sesiones', 'series', 'planes', 'suscripciones', 'suscripcion_pausas', 'pagos', 'dispositivos', 'ingresos', 'avisos'];

let db;
let a; // cada uno: { gimnasio, socio, rutina, dia, ejercicio, planificado, sesion, plan, suscripcion }
let b;

before(async () => {
  db = await conectarComoAdmin();
});
after(() => db.end());
beforeEach(async () => {
  await db.query('begin');
  a = await armar('prueba-a');
  b = await armar('prueba-b');
});
afterEach(() => db.query('rollback'));

/** Agrega una fila y devuelve su id. */
async function agregar(tabla, datos) {
  const columnas = Object.keys(datos);
  const { rows } = await db.query(
    `insert into ${tabla} (${columnas.join(', ')}) values (${columnas.map((_, i) => `$${i + 1}`).join(', ')}) returning id`,
    Object.values(datos),
  );
  return rows[0].id;
}

/** Un gimnasio con un socio, un ejercicio propio, una rutina de un día, una sesión abierta con una serie, una cuota con una pausa y un pago, un ingreso y un aviso. */
async function armar(slug) {
  const gimnasio = await agregar('gimnasios', { nombre: slug, slug });
  const socio = await agregar('socios', { gimnasio_id: gimnasio, nombre: 'Ana', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  const ejercicio = await agregar('ejercicios', { gimnasio_id: gimnasio, nombre: `Propio de ${slug}`, musculo_principal: 'pecho' });
  const rutina = await agregar('rutinas', { gimnasio_id: gimnasio, socio_id: socio, dias_por_semana: 3, desde: '2026-01-01' });
  const dia = await agregar('rutina_dias', { gimnasio_id: gimnasio, rutina_id: rutina, orden: 1, nombre: 'Pecho' });
  const planificado = await agregar('rutina_ejercicios', planificar({ gimnasio, dia, ejercicio }));
  await agregar('rutina_series', serie({ gimnasio, planificado }));
  const sesion = await agregar('sesiones', { gimnasio_id: gimnasio, socio_id: socio, rutina_dia_id: dia });
  await agregar('series', hacer({ gimnasio, sesion, ejercicio }));
  const plan = await agregar('planes', { gimnasio_id: gimnasio, nombre: 'Mensual', precio: 100, vencimiento: 'mes_desde_alta' });
  const suscripcion = await agregar('suscripciones', suscribir({ gimnasio, socio, plan }));
  await agregar('suscripcion_pausas', { gimnasio_id: gimnasio, suscripcion_id: suscripcion, desde: '2026-01-10', hasta: '2026-01-12' });
  const admin = await agregar('staff', { gimnasio_id: gimnasio, rol: 'admin', nombre: 'Carla', apellido: 'Prueba', email: 'carla@example.com' });
  await agregar('pagos', pagar({ gimnasio, suscripcion, admin }));
  const entrada = await agregar('dispositivos', { gimnasio_id: gimnasio, tipo: 'entrada', clave: `clave de ${slug}`, autorizado_por: admin });
  await agregar('ingresos', { gimnasio_id: gimnasio, socio_id: socio, dispositivo_id: entrada });
  await agregar('avisos', { gimnasio_id: gimnasio, texto: 'Un aviso', desde: '2026-01-01' });
  return { gimnasio, socio, ejercicio, rutina, dia, planificado, sesion, plan, suscripcion, admin, entrada };
}

const planificar = ({ gimnasio, dia, ejercicio }, cambios) => ({
  gimnasio_id: gimnasio, rutina_dia_id: dia, ejercicio_id: ejercicio, orden: 1, series_objetivo: 1, reps_min: 8, reps_max: 10, ...cambios,
});
const serie = ({ gimnasio, planificado }, cambios) => ({
  gimnasio_id: gimnasio, rutina_ejercicio_id: planificado, numero: 1, reps_min: 8, reps_max: 8, ...cambios,
});
const terminada = (cambios) => ({ gimnasio_id: a.gimnasio, inicio: '2026-01-02', fin: '2026-01-02', ...cambios });
const hacer = ({ gimnasio, sesion, ejercicio }, cambios) => ({
  gimnasio_id: gimnasio, sesion_id: sesion, ejercicio_id: ejercicio, numero: 1, reps: 8, peso_kg: 60, ...cambios,
});

const suscribir = ({ gimnasio, socio, plan }, cambios) => ({
  gimnasio_id: gimnasio, socio_id: socio, plan_id: plan, desde: '2026-01-01', hasta: '2026-02-01', precio: 100, ...cambios,
});
const pausar = ({ gimnasio, suscripcion }, desde, hasta = null) => ({ gimnasio_id: gimnasio, suscripcion_id: suscripcion, desde, hasta });

const pagar = ({ gimnasio, suscripcion, admin }, cambios) => ({
  gimnasio_id: gimnasio, suscripcion_id: suscripcion, fecha: '2026-01-01', monto: 100, medio: 'efectivo', cargado_por: admin, ...cambios,
});

/** Desde acá, los permisos son los de la app, parada en ese gimnasio. */
async function comoLaApp(gimnasio) {
  await db.query('set local role persistencia_app');
  if (gimnasio) await db.query(`select set_config('app.gimnasio_id', $1, true)`, [gimnasio]);
}

const contar = async (tabla) => (await db.query(`select count(*)::int as n from ${tabla}`)).rows[0].n;

test('la app ve lo de su gimnasio y de ningún otro', async () => {
  await comoLaApp(a.gimnasio);
  for (const tabla of TABLAS) {
    const { rows } = await db.query(`select distinct gimnasio_id from ${tabla}`);
    assert.deepEqual(rows, [{ gimnasio_id: a.gimnasio }], tabla);
  }
});

test('sin gimnasio indicado, la app no ve nada', async () => {
  await comoLaApp();
  for (const tabla of TABLAS) assert.equal(await contar(tabla), 0, tabla);
});

test('los ejercicios comunes los ven todos y los propios solo su gimnasio', async () => {
  await agregar('ejercicios', { nombre: 'Común de prueba', musculo_principal: 'gemelos' });
  await comoLaApp(a.gimnasio);
  const { rows } = await db.query(`select nombre from ejercicios where nombre like '%prueba-_' or nombre = 'Común de prueba' order by nombre`);
  assert.deepEqual(rows.map((fila) => fila.nombre), ['Común de prueba', 'Propio de prueba-a']);
});

test('un ejercicio común no se repite', async () => {
  const comun = { nombre: 'Común de prueba', musculo_principal: 'gemelos' };
  await agregar('ejercicios', comun);
  await assert.rejects(agregar('ejercicios', comun), { code: REPETIDO });
});

test('en un gimnasio, un ejercicio no se repite aunque se escriba con otras mayúsculas o sin tildes', async () => {
  const propio = (gimnasio_id, nombre) => ({ gimnasio_id, nombre, musculo_principal: 'gemelos' });
  await agregar('ejercicios', propio(a.gimnasio, 'Saltos al cajón'));
  await agregar('ejercicios', propio(b.gimnasio, 'Saltos al cajón'));
  await assert.rejects(agregar('ejercicios', propio(a.gimnasio, 'SALTOS al Cajon')), { code: REPETIDO });
});

for (const tabla of ['ejercicios', ...TABLAS]) {
  test(`la app no puede escribir en ${tabla}`, async () => {
    await comoLaApp(a.gimnasio);
    for (const sql of [`update ${tabla} set id = id`, `delete from ${tabla}`, `insert into ${tabla} (id) values (gen_random_uuid())`]) {
      await db.query('savepoint antes');
      await assert.rejects(db.query(sql), { code: SIN_PERMISO });
      await db.query('rollback to antes');
    }
  });
}

test('un socio tiene una sola rutina activa, y puede tener anteriores', async () => {
  const otra = { gimnasio_id: a.gimnasio, socio_id: a.socio, dias_por_semana: 2, desde: '2026-02-01' };
  await agregar('rutinas', { ...otra, activa: false });
  await agregar('rutinas', { ...otra, activa: false });
  await assert.rejects(agregar('rutinas', otra), { code: REPETIDO });
});

for (const [que, tabla, datos] of [
  ['una rutina no puede ser de un socio de otro gimnasio', 'rutinas', () => ({ gimnasio_id: a.gimnasio, socio_id: b.socio, dias_por_semana: 3, desde: '2026-01-01', activa: false })],
  ['un día no puede ser de una rutina de otro gimnasio', 'rutina_dias', () => ({ gimnasio_id: a.gimnasio, rutina_id: b.rutina, orden: 2, nombre: 'X' })],
  ['un ejercicio planificado no puede ser de un día de otro gimnasio', 'rutina_ejercicios', () => planificar({ ...a, dia: b.dia }, { orden: 2 })],
  ['una serie no puede ser de un ejercicio de otro gimnasio', 'rutina_series', () => serie({ ...a, planificado: b.planificado }, { numero: 2 })],
  ['una sesión no puede ser de un socio de otro gimnasio', 'sesiones', () => terminada({ socio_id: b.socio })],
  ['una sesión no puede ser de un día de otro gimnasio', 'sesiones', () => terminada({ socio_id: a.socio, rutina_dia_id: b.dia })],
  ['una serie hecha no puede ser de una sesión de otro gimnasio', 'series', () => hacer({ ...a, sesion: b.sesion })],
  ['un ingreso no puede ser de un socio de otro gimnasio', 'ingresos', () => ({ gimnasio_id: a.gimnasio, socio_id: b.socio })],
  ['un ingreso no lo puede leer la entrada de otro gimnasio', 'ingresos', () => ({ gimnasio_id: a.gimnasio, socio_id: a.socio, dispositivo_id: b.entrada })],
  ['una cuota no puede ser de un socio de otro gimnasio', 'suscripciones', () => suscribir({ ...a, socio: b.socio })],
  ['una cuota no puede ser de un plan de otro gimnasio', 'suscripciones', () => suscribir({ ...a, plan: b.plan })],
  ['una pausa no puede ser de una cuota de otro gimnasio', 'suscripcion_pausas', () => pausar({ ...a, suscripcion: b.suscripcion }, '2026-01-20')],
]) {
  test(que, async () => {
    await assert.rejects(agregar(tabla, datos()), { code: NO_CORRESPONDE });
  });
}

for (const [que, tabla, datos, code = NO_CUMPLE] of [
  ['un músculo que no está en la figura', 'ejercicios', () => ({ nombre: 'X', musculo_principal: 'cuello' })],
  ['un músculo de apoyo que no está en la figura', 'ejercicios', () => ({ nombre: 'X', musculo_principal: 'pecho', musculos_secundarios: ['triceps', 'cuello'] })],
  ['el mismo músculo como principal y de apoyo', 'ejercicios', () => ({ nombre: 'X', musculo_principal: 'pecho', musculos_secundarios: ['pecho'] })],
  ['un dibujo sin nombre', 'ejercicios', () => ({ nombre: 'X', musculo_principal: 'pecho', movimiento: '' })],
  ['un ejercicio propio repetido', 'ejercicios', () => ({ nombre: 'Propio de prueba-a', gimnasio_id: a.gimnasio, musculo_principal: 'pecho' }), REPETIDO],
  ['ocho días por semana', 'rutinas', () => ({ gimnasio_id: a.gimnasio, socio_id: a.socio, dias_por_semana: 8, desde: '2026-01-01', activa: false })],
  ['una rutina que termina antes de empezar', 'rutinas', () => ({ gimnasio_id: a.gimnasio, socio_id: a.socio, dias_por_semana: 3, desde: '2026-02-01', hasta: '2026-01-01', activa: false })],
  ['dos días con el mismo orden', 'rutina_dias', () => ({ gimnasio_id: a.gimnasio, rutina_id: a.rutina, orden: 1, nombre: 'X' }), REPETIDO],
  ['dos ejercicios con el mismo orden', 'rutina_ejercicios', () => planificar(a), REPETIDO],
  ['el mismo ejercicio dos veces en un día', 'rutina_ejercicios', () => planificar(a, { orden: 2 }), REPETIDO],
  ['cero series', 'rutina_ejercicios', () => planificar(a, { orden: 2, series_objetivo: 0 })],
  ['un máximo de repeticiones menor al mínimo', 'rutina_ejercicios', () => planificar(a, { orden: 2, reps_max: 7 })],
  ['un peso negativo', 'rutina_ejercicios', () => planificar(a, { orden: 2, peso_sugerido_kg: -5 })],
  ['dos veces la misma serie', 'rutina_series', () => serie(a), REPETIDO],
  ['una sesión que termina antes de empezar', 'sesiones', () => terminada({ socio_id: a.socio, fin: '2026-01-01' })],
  ['otra sesión si ya tiene una abierta', 'sesiones', () => ({ gimnasio_id: a.gimnasio, socio_id: a.socio }), REPETIDO],
  ['dos veces la misma serie hecha', 'series', () => hacer(a), REPETIDO],
  ['una serie hecha sin repeticiones', 'series', () => hacer(a, { numero: 2, reps: 0 })],
  ['una serie hecha con cero kilos', 'series', () => hacer(a, { numero: 2, peso_kg: 0 })],
  ['un plan repetido', 'planes', () => ({ gimnasio_id: a.gimnasio, nombre: 'Mensual', precio: 100, vencimiento: 'fin_de_mes' }), REPETIDO],
  ['un plan con un vencimiento que no existe', 'planes', () => ({ gimnasio_id: a.gimnasio, nombre: 'X', precio: 100, vencimiento: 'nunca' })],
  ['un precio negativo', 'suscripciones', () => suscribir(a, { precio: -1 })],
  ['una cuota que vence antes de empezar', 'suscripciones', () => suscribir(a, { hasta: '2025-12-31' })],
  ['una cuota quitada sin saber quién', 'suscripciones', () => suscribir(a, { quitada_en: '2026-01-02' })],
  ['una cuota quitada por alguien de otro gimnasio', 'suscripciones', () => suscribir(a, { quitada_en: '2026-01-02', quitada_por: b.admin }), NO_CORRESPONDE],
  ['un pago negativo', 'pagos', () => pagar(a, { monto: -1 })],
  ['un pago con algo que no existe', 'pagos', () => pagar(a, { medio: 'cheque' })],
  ['un pago de la cuota de otro gimnasio', 'pagos', () => pagar(a, { suscripcion_id: b.suscripcion }), NO_CORRESPONDE],
  ['un aviso en blanco', 'avisos', () => ({ gimnasio_id: a.gimnasio, texto: ' ', desde: '2026-01-01' })],
  ['un aviso que termina antes de empezar', 'avisos', () => ({ gimnasio_id: a.gimnasio, texto: 'X', desde: '2026-01-02', hasta: '2026-01-01' })],
  ['una pausa que termina antes de empezar', 'suscripcion_pausas', () => pausar(a, '2026-01-20', '2026-01-19')],
  ['una pausa encimada con otra', 'suscripcion_pausas', () => pausar(a, '2026-01-12', '2026-01-15'), ENCIMADAS],
]) {
  test(`no se guarda ${que}`, async () => {
    await assert.rejects(agregar(tabla, datos()), { code });
  });
}

test('mientras una pausa sigue abierta no se puede cargar otra', async () => {
  await agregar('suscripcion_pausas', pausar(a, '2026-01-13'));
  await assert.rejects(agregar('suscripcion_pausas', pausar(a, '2026-01-25')), { code: ENCIMADAS });
});

test('un gimnasio nuevo avisa el vencimiento con 7 días', async () => {
  const { rows } = await db.query('select dias_aviso_vencimiento as dias from gimnasios where id = $1', [a.gimnasio]);
  assert.deepEqual(rows, [{ dias: 7 }]);
});

test('una rutina con la que ya se entrenó no se puede borrar', async () => {
  await assert.rejects(db.query('delete from rutinas where id = $1', [a.rutina]), { code: NO_CORRESPONDE });
});

test('al borrar una rutina sin usar se van sus partes, y los ejercicios quedan', async () => {
  await db.query('delete from sesiones where gimnasio_id = $1', [a.gimnasio]);
  await db.query('delete from rutinas where id = $1', [a.rutina]);
  for (const tabla of PARTES) {
    assert.equal((await db.query(`select 1 from ${tabla} where gimnasio_id = $1`, [a.gimnasio])).rowCount, 0, tabla);
  }
  assert.equal((await db.query('select 1 from ejercicios where id = $1', [a.ejercicio])).rowCount, 1);
});

test('la demo se puede cargar dos veces: Martín queda con su rutina y Lucía sin ninguna', async () => {
  await cargarDemo(db);
  await cargarDemo(db);
  const { rows } = await db.query(
    `select s.nombre as socio, d.orden, d.nombre as dia, count(e.id)::int as ejercicios, sum(e.series_objetivo)::int as series
     from socios s
     join gimnasios g on g.id = s.gimnasio_id and g.slug = 'vertice'
     left join rutinas r on r.socio_id = s.id and r.activa
     left join rutina_dias d on d.rutina_id = r.id
     left join rutina_ejercicios e on e.rutina_dia_id = d.id
     where s.email in ('martin@example.com', 'lucia@example.com')
     group by s.nombre, d.orden, d.nombre order by s.nombre, d.orden`,
  );
  assert.deepEqual(rows, [
    { socio: 'Lucía', orden: null, dia: null, ejercicios: 0, series: null },
    { socio: 'Martín', orden: 1, dia: 'Espalda y bíceps', ejercicios: 5, series: 16 },
    { socio: 'Martín', orden: 2, dia: 'Pecho y tríceps', ejercicios: 5, series: 15 },
    { socio: 'Martín', orden: 3, dia: 'Piernas', ejercicios: 5, series: 17 },
  ]);
});

test('en stage, cada uno de la demo entra con el correo que le toca, y a nadie le queda uno de ejemplo', async () => {
  await db.query("update gimnasios set slug = 'otro' where slug = 'vertice'");
  await cargarDemo(db, (usuario) => `ana+${usuario}@correo.com`);
  const { rows } = await db.query(
    `select email from (select gimnasio_id, email from socios union all select gimnasio_id, email from staff) t
     join gimnasios g on g.id = t.gimnasio_id and g.slug = 'vertice' order by email`,
  );
  assert.deepEqual(rows.map(({ email }) => email), ['ana+carla@correo.com', 'ana+diego@correo.com', 'ana+lucia@correo.com', 'ana+martin@correo.com']);
  assert.equal((await db.query("select from pagos p join staff s on s.id = p.cargado_por where s.email = 'ana+carla@correo.com'")).rowCount, 2);
});

test('la API de Supabase no puede leer ni ejecutar nada, ni lo que se cree después', async () => {
  // Así viene un proyecto nuevo: esos roles existen y tienen permiso sobre todo.
  await db.query('create role anon');
  for (const que of ['tables', 'sequences', 'functions']) {
    await db.query(`grant all on all ${que} in schema public to anon`);
    await db.query(`alter default privileges in schema public grant all on ${que} to anon`);
  }
  const puede = async (tabla, funcion) =>
    (await db.query("select has_table_privilege('anon', $1, 'select') as leer, has_function_privilege('anon', $2, 'execute') as ejecutar", [tabla, funcion])).rows[0];
  assert.deepEqual(await puede('socios', 'crear_socio(text, text, text)'), { leer: true, ejecutar: true });

  await db.query(await readFile(new URL('./cerrar-api.sql', import.meta.url), 'utf8'));
  await db.query('create table nueva (id int)');
  await db.query("create function nueva() returns int language sql as 'select 1'");
  await db.query('revoke execute on function nueva() from public'); // como hacen todas las migraciones
  assert.deepEqual(await puede('socios', 'crear_socio(text, text, text)'), { leer: false, ejecutar: false });
  assert.deepEqual(await puede('nueva', 'nueva()'), { leer: false, ejecutar: false });

  // Tampoco llega a las funciones que Postgres le deja ejecutar a cualquiera. La app sí.
  const { rows } = await db.query("select r as rol, has_schema_privilege(r, 'public', 'usage') as llega from unnest(array['anon', 'persistencia_app']) r");
  assert.deepEqual(rows, [{ rol: 'anon', llega: false }, { rol: 'persistencia_app', llega: true }]);
});

test('en la demo, Martín ya hizo los dos primeros días, una sola vez cada uno', async () => {
  await cargarDemo(db);
  await cargarDemo(db);
  const { rows } = await db.query(
    `select d.orden from sesiones s
     join socios m on m.id = s.socio_id and m.email = 'martin@example.com'
     join gimnasios g on g.id = s.gimnasio_id and g.slug = 'vertice'
     join rutina_dias d on d.id = s.rutina_dia_id
     order by s.inicio`,
  );
  assert.deepEqual(rows, [{ orden: 1 }, { orden: 2 }]);
});

test('en la demo, Martín vino hace tres días y ayer, y Lucía ayer; cargarla otra vez no los repite', async () => {
  await cargarDemo(db);
  await cargarDemo(db);
  const { rows } = await db.query(
    `select m.nombre, array_agg((now() at time zone g.zona_horaria)::date - (i.entro_en at time zone g.zona_horaria)::date order by i.entro_en) as hace
     from ingresos i
     join socios m on m.id = i.socio_id
     join gimnasios g on g.id = i.gimnasio_id and g.slug = 'vertice'
     group by m.nombre order by m.nombre`,
  );
  assert.deepEqual(rows, [{ nombre: 'Lucía', hace: [1] }, { nombre: 'Martín', hace: [3, 1] }]);
});

test('en la demo hay dos avisos: uno que termina pasado mañana y otro sin fin', async () => {
  await cargarDemo(db);
  await cargarDemo(db);
  const { rows } = await db.query(
    `select v.texto, v.hasta - (now() at time zone g.zona_horaria)::date as faltan
     from avisos v join gimnasios g on g.id = v.gimnasio_id and g.slug = 'vertice'
     order by v.desde desc`,
  );
  assert.deepEqual(rows.map((fila) => fila.faltan), [2, null]);
  assert.match(rows[0].texto, /^El \p{L}+ \d+ cerramos a las 14$/u);
});

test('en la demo, Martín tiene la cuota al día y Lucía, vencida; cargarla otra vez la renueva', async () => {
  await cargarDemo(db);
  await db.query(`update suscripciones set desde = desde - 90, hasta = hasta - 90`);
  await cargarDemo(db);
  const { rows } = await db.query(
    `select m.nombre, s.hasta - (now() at time zone g.zona_horaria)::date as faltan
     from suscripciones s
     join socios m on m.id = s.socio_id
     join gimnasios g on g.id = s.gimnasio_id and g.slug = 'vertice'
     order by m.nombre`,
  );
  assert.deepEqual(rows, [{ nombre: 'Lucía', faltan: -5 }, { nombre: 'Martín', faltan: 17 }]);
});

test('en la demo, la pirámide de la prensa tiene una fila por serie', async () => {
  await cargarDemo(db);
  const { rows } = await db.query(
    `select j.nombre, e.series_objetivo as series, e.reps_min, e.reps_max,
       array_agg(s.peso_sugerido_kg::float || 'x' || s.reps_min order by s.numero) as detalle
     from rutina_series s
     join rutina_ejercicios e on e.id = s.rutina_ejercicio_id
     join ejercicios j on j.id = e.ejercicio_id
     join gimnasios g on g.id = e.gimnasio_id and g.slug = 'vertice'
     group by j.nombre, e.id`,
  );
  assert.deepEqual(rows, [{ nombre: 'Prensa a 45°', series: 3, reps_min: 8, reps_max: 12, detalle: ['110x12', '120x10', '130x8'] }]);
});

test('el catálogo común tiene ejercicios para todos los músculos, y cargarlo de nuevo no los repite', async () => {
  const ids = await cargarEjercicios(db);
  assert.deepEqual(await cargarEjercicios(db), ids);
  const { rows } = await db.query(
    'select unnest(musculos()) as falta except select musculo_principal from ejercicios where gimnasio_id is null and id = any($1)',
    [Object.values(ids)],
  );
  assert.deepEqual(rows, []);
});

test('en la demo, los cinco ejercicios de piernas tienen su dibujo, y se les ve el músculo que trabajan', async () => {
  await cargarDemo(db);
  const { rows } = await db.query('select nombre, movimiento, musculo_principal as musculo from ejercicios where movimiento is not null order by nombre');
  assert.deepEqual(rows.map(({ nombre }) => nombre), ['Curl femoral', 'Gemelos de pie', 'Peso muerto rumano', 'Prensa a 45°', 'Sentadilla con barra']);
  for (const { nombre, movimiento, musculo } of rows) {
    assert.ok(MOVIMIENTOS[movimiento], nombre);
    assert.ok(Object.values(MUSCULOS_DE_PERFIL).some((musculos) => musculos[musculo]), `${nombre}: ${musculo}`);
  }
  assert.deepEqual(rows.map(({ movimiento }) => movimiento).sort(), Object.keys(MOVIMIENTOS).sort());
});
