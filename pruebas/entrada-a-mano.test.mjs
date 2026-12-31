// Prueba contra la base local la entrada que carga el equipo cuando un socio se olvida, y el aviso al que empieza a entrenar sin entrar.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, dia, gimnasio, otro, socio, ZONA } from './ayuda.mjs';

const { cargarRutina } = await import('@/servidor/armar-rutina');
const { comoSocio, enGimnasio } = await import('@/servidor/base');
const { autorizarEntrada, entradaDelPedido, quitarEntrada, registrarIngreso } = await import('@/servidor/entrada');
const { empezarEntrenamiento, terminarEntrenamiento } = await import('@/servidor/entrenamiento');
const { cargarIngreso, quitarIngreso, ultimosDias } = await import('@/servidor/ingresos');
const { mostrarPase, paseDelSocio } = await import('@/servidor/pase');
const { rutinaDelSocio } = await import('@/servidor/rutina');
const { quienesEntrenan } = await import('@/servidor/sala');
const { semanaDelSocio } = await import('@/servidor/semana');

const SIN_PERMISO = { code: '42501' };
const LISTO = { ok: true };

const agregarStaff = (rol, nombre, donde = gimnasio) =>
  agregar('staff', { gimnasio_id: donde.id, rol, nombre, apellido: 'Prueba', email: `${rol}${Math.random()}@example.com`.toLowerCase() });

let instructor;
beforeEach(async () => {
  // Las dos cambian lo que se le avisa al socio: cada prueba empieza sin nadie que lea los pases.
  await db.query('update dispositivos set quitado_en = now() where gimnasio_id = any($1) and quitado_en is null', [[gimnasio.id, otro.id]]);
  instructor = await agregarStaff('instructor', 'Diego');
});

const cargar = (cuando = 'hoy', cual = socio) => cargarIngreso(gimnasio, instructor, cual, cuando);
const ingresos = async () => (await db.query('select entro_en, dispositivo_id, cargado_en, cargado_por from ingresos where socio_id = $1 order by entro_en', [socio])).rows;
/** La hora de ese día en el gimnasio. */
const alas = async (cuando, hora) => (await db.query('select ($1::date + $2::time) at time zone $3 as hora', [cuando, hora, ZONA])).rows[0].hora;
const entro = async (cuando, hora) => agregar('ingresos', { gimnasio_id: gimnasio.id, socio_id: socio, entro_en: await alas(cuando, hora) });

/** Pone alguien a leer pases, y devuelve cómo pasar por ahí. */
async function ponerEntrada(donde = gimnasio) {
  const admin = await agregarStaff('admin', 'Carla', donde);
  const cookie = (await autorizarEntrada(donde, admin)).split(';')[0];
  const { id } = await entradaDelPedido(donde, new Headers({ cookie }));
  return { pasar: () => registrarIngreso(donde, id, paseDelSocio(donde, socio).codigo), quitar: () => quitarEntrada(donde, admin, id) };
}

async function darRutina() {
  const ejercicio = await agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: `Press ${Math.random()}`, musculo_principal: 'pecho', musculos_secundarios: [] });
  const plan = { ejercicio, series: 2, repsMin: 8, repsMax: 10, peso: 60, distintas: null, descanso: 90, nota: null };
  await cargarRutina(gimnasio, instructor, socio, [{ nombre: 'Empuje', ejercicios: [plan] }]);
  return (await rutinaDelSocio(gimnasio, socio)).dias[0].id;
}

test('la de hoy queda con la hora de ahora y quién la cargó, y cuenta en su semana', async () => {
  assert.deepEqual(await cargar(), LISTO);
  const [ingreso, ...mas] = await ingresos();
  assert.deepEqual([mas.length, ingreso.dispositivo_id, ingreso.cargado_por], [0, null, instructor]);
  assert.ok(Math.abs(Date.now() - ingreso.entro_en) < 60_000);
  assert.deepEqual(ingreso.cargado_en, ingreso.entro_en);

  const { vino, hoy, entro } = await semanaDelSocio(gimnasio, socio);
  assert.deepEqual(vino, [hoy]);
  assert.match(entro, /^\d\d:\d\d$/);
});

test('si entrenó ese día, la hora es la de cuando empezó; si no, y ya pasó, el mediodía', async () => {
  for (const inicio of [await alas(dia(-1), '18:20'), await alas(dia(-1), '20:00')]) {
    await agregar('sesiones', { gimnasio_id: gimnasio.id, socio_id: socio, inicio, fin: inicio });
  }
  await cargar(dia(-1));
  await cargar(dia(-2));
  assert.deepEqual((await ingresos()).map(({ entro_en }) => entro_en), [await alas(dia(-2), '12:00'), await alas(dia(-1), '18:20')]);
});

test('un día que ya tenía entrada queda como estaba, aunque la carguen dos a la vez', async () => {
  await entro(dia(-1), '09:30');
  assert.deepEqual(await cargar(dia(-1)), LISTO);
  assert.deepEqual((await ingresos()).map(({ cargado_por }) => cargado_por), [null]);

  assert.deepEqual(await Promise.all([cargar(), cargar(), cargar()]), [LISTO, LISTO, LISTO]);
  assert.equal((await ingresos()).length, 2);
});

test('si después muestra su pase es la misma visita', async () => {
  const { pasar } = await ponerEntrada();
  await cargar();
  assert.equal((await pasar()).nuevo, false);
  assert.equal((await ingresos()).length, 1);
});

test('se puede hasta seis días para atrás, y solo una fecha de verdad', async () => {
  for (const cuando of [dia(-6), dia(0)]) assert.deepEqual(await cargar(cuando), LISTO, cuando);
  for (const cuando of [dia(-7), dia(1), '2026-02-30', '29/12/2026', 'ayer', '']) assert.deepEqual(await cargar(cuando), { error: 'fecha' }, cuando);
  assert.equal((await ingresos()).length, 2);
});

test('se quita la que se cargó a mano, y nunca una que leyó la entrada', async () => {
  const quitar = (cuando) => quitarIngreso(gimnasio, instructor, socio, cuando);
  await entro(dia(-1), '09:30');
  await cargar(dia(-2));
  await cargar();
  assert.deepEqual(await quitar(dia(-1)), { error: 'no_existe' });
  assert.deepEqual(await quitar(dia(-2)), LISTO);
  assert.deepEqual(await quitar(dia(-2)), { error: 'no_existe' });
  assert.equal((await ingresos()).length, 2);
  assert.deepEqual(await quitar('hoy'), LISTO);
  assert.deepEqual((await ingresos()).map(({ cargado_por }) => cargado_por), [null]);
});

test('el equipo ve sus últimos siete días: a qué hora entró, o quién la cargó', async () => {
  await entro(dia(-6), '00:00');
  await entro(dia(-7), '23:59');
  await entro(dia(-3), '08:05');
  await entro(dia(-3), '19:40');
  await cargar(dia(-1));
  assert.deepEqual(await ultimosDias(gimnasio, socio), [
    { dia: dia(-6), entro: { hora: '00:00', cargo: null } },
    { dia: dia(-5), entro: null },
    { dia: dia(-4), entro: null },
    { dia: dia(-3), entro: { hora: '19:40', cargo: null } },
    { dia: dia(-2), entro: null },
    { dia: dia(-1), entro: { hora: '12:00', cargo: 'Diego' } },
    { dia: dia(0), entro: null },
  ]);
  assert.ok((await ultimosDias(otro, socio)).every(({ entro }) => entro === null));
});

test('la carga y la quita solo el equipo de ese gimnasio, también recepción', async () => {
  const deOtro = await agregarStaff('admin', 'Beto', otro);
  for (const quien of [deOtro, socio]) {
    await assert.rejects(cargarIngreso(gimnasio, quien, socio, 'hoy'), SIN_PERMISO);
    await assert.rejects(quitarIngreso(gimnasio, quien, socio, 'hoy'), SIN_PERMISO);
  }
  await assert.rejects(comoSocio(gimnasio.id, socio, (tx) => tx.query('select cargar_ingreso($1, null)', [socio])), SIN_PERMISO); // que nadie se anote desde su casa
  await assert.rejects(enGimnasio(gimnasio.id, (tx) => tx.query('delete from ingresos')), SIN_PERMISO);
  assert.deepEqual(await cargarIngreso(otro, deOtro, socio, 'hoy'), { error: 'no_existe' });
  for (const cual of ['cualquier cosa', instructor]) assert.deepEqual(await cargar('hoy', cual), { error: 'no_existe' });
  assert.equal((await ingresos()).length, 0);

  assert.deepEqual(await cargarIngreso(gimnasio, await agregarStaff('recepcion', 'Rita'), socio, 'hoy'), LISTO);
  assert.deepEqual(await quitarIngreso(otro, deOtro, socio, 'hoy'), { error: 'no_existe' });
  assert.equal((await ingresos()).length, 1);
});

test('al cargarle la de hoy se cierra su pase; la de otro día, no', async () => {
  const ultimo = async () => (await mostrarPase(gimnasio, socio)).ingreso;
  await entro(dia(-1), '09:30');
  const antes = await ultimo();
  await cargar(dia(-2));
  assert.equal(await ultimo(), antes);
  await cargar();
  assert.notEqual(await ultimo(), antes);
});

test('al empezar sin haber entrado se le avisa una vez, y puede empezar igual', async () => {
  const { pasar } = await ponerEntrada();
  const empuje = await darRutina();
  await entro(dia(-1), '23:59'); // la de ayer no vale para hoy
  assert.deepEqual(await empezarEntrenamiento(gimnasio, socio, empuje), { error: 'sin_entrada' });
  assert.equal((await rutinaDelSocio(gimnasio, socio)).enCurso, null);

  const { id } = await empezarEntrenamiento(gimnasio, socio, empuje, true);
  assert.ok(id);
  assert.deepEqual(await empezarEntrenamiento(gimnasio, socio, empuje), { id }); // ya está entrenando: no pregunta de nuevo
  await terminarEntrenamiento(gimnasio, socio);

  await pasar();
  assert.ok((await empezarEntrenamiento(gimnasio, socio, empuje)).id);
});

test('con la entrada cargada a mano, o donde nadie lee los pases, empieza sin que se le avise nada', async () => {
  await ponerEntrada(otro); // la de otro gimnasio no cuenta
  const empuje = await darRutina();
  assert.ok((await empezarEntrenamiento(gimnasio, socio, empuje)).id);
  await terminarEntrenamiento(gimnasio, socio);

  const { quitar } = await ponerEntrada();
  assert.deepEqual(await empezarEntrenamiento(gimnasio, socio, empuje), { error: 'sin_entrada' });
  await cargar();
  assert.ok((await empezarEntrenamiento(gimnasio, socio, empuje)).id);
  await terminarEntrenamiento(gimnasio, socio);

  await quitarIngreso(gimnasio, instructor, socio, 'hoy');
  await quitar();
  assert.ok((await empezarEntrenamiento(gimnasio, socio, empuje)).id);
});

test('en la sala se ve quién entrena sin haber entrado, y al cargársela deja de verse', async () => {
  const falta = async () => (await quienesEntrenan(gimnasio)).gente.find(({ id }) => id === socio).sinEntrada;
  await empezarEntrenamiento(gimnasio, socio, await darRutina());
  assert.equal(await falta(), false); // nadie lee los pases: no hay qué marcar
  await ponerEntrada();
  assert.equal(await falta(), true);
  await cargar();
  assert.equal(await falta(), false);

  const [{ entro_en }] = await ingresos();
  const { rows } = await db.query('select inicio from sesiones where socio_id = $1', [socio]);
  assert.deepEqual(entro_en, rows[0].inicio);
});
