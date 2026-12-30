// Prueba la rutina del socio y qué día le toca, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agregar, db, gimnasio, otro, socio, ZONA } from './ayuda.mjs';

const { rutinaDelSocio } = await import('@/servidor/rutina');
const { fechaLarga } = await import('@/comun/fecha');
const { MUSCULOS } = await import('@/comun/musculos');
const { contar, describirSeries } = await import('@/comun/texto');

/** Le carga una rutina con esos días, sin ejercicios. Devuelve el id de cada día. */
async function cargarRutina(...nombres) {
  const rutina = await agregar('rutinas', { gimnasio_id: gimnasio.id, socio_id: socio, dias_por_semana: 3, desde: '2026-01-01' });
  const dias = [];
  for (const [i, nombre] of nombres.entries()) {
    dias.push(await agregar('rutina_dias', { gimnasio_id: gimnasio.id, rutina_id: rutina, orden: i + 1, nombre }));
  }
  return dias;
}

let ejercicios = 0;
/** Le pone un ejercicio nuevo a un día. Devuelve el id dentro de la rutina. */
async function planificar(dia, orden, series, principal, secundarios, cambios) {
  const nombre = `Ejercicio ${orden}`;
  const ejercicio = await agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: `${nombre} (${++ejercicios})`, musculo_principal: principal, musculos_secundarios: secundarios });
  return agregar('rutina_ejercicios', { gimnasio_id: gimnasio.id, rutina_dia_id: dia, ejercicio_id: ejercicio, orden, series_objetivo: series, reps_min: 8, reps_max: 10, ...cambios });
}

const horasAtras = (horas) => new Date(Date.now() - horas * 3_600_000);
const entreno = (dia, inicio, cambios) =>
  agregar('sesiones', { gimnasio_id: gimnasio.id, socio_id: socio, rutina_dia_id: dia, inicio, fin: inicio, ...cambios });
const rutina = () => rutinaDelSocio(gimnasio, socio);
const toca = async () => {
  const { dias, toca } = await rutina();
  return dias[toca].nombre;
};
const hechos = async () => (await rutina()).dias.map(({ hecho }) => hecho);

const { hoy, lunes } = (
  await db.query(
    `select extract(isodow from ahora)::int - 1 as hoy, date_trunc('week', ahora) at time zone $1 as lunes
     from (select now() at time zone $1 as ahora) a`,
    [ZONA],
  )
).rows[0];
/** Tantos días y horas después del comienzo del lunes. */
const momento = (dias, horas = 0) => new Date(lunes.getTime() + (dias * 24 + horas) * 3_600_000);

test('sin rutina no hay nada que mostrar', async () => {
  assert.equal(await rutina(), null);
});

test('la primera vez toca el primer día', async () => {
  const ids = await cargarRutina('Uno', 'Dos');
  assert.deepEqual(await rutina(), {
    dias: ['Uno', 'Dos'].map((nombre, i) => ({ id: ids[i], nombre, ejercicios: [], musculos: [], hecho: null })),
    toca: 0,
    hoy,
    loDeHoy: null,
    enCurso: null,
  });
});

test('después toca el que sigue al último que hizo, y al terminar vuelve a empezar', async () => {
  const [uno, dos, tres] = await cargarRutina('Uno', 'Dos', 'Tres');
  await entreno(uno, horasAtras(24 * 40)); // aunque haya faltado más de un mes
  assert.equal(await toca(), 'Dos');
  await entreno(dos, horasAtras(24 * 4));
  assert.equal(await toca(), 'Tres');
  await entreno(tres, horasAtras(24 * 2));
  assert.equal(await toca(), 'Uno');
});

test('si hizo un día salteado, sigue desde ese', async () => {
  const [, dos] = await cargarRutina('Uno', 'Dos', 'Tres');
  await entreno(dos, horasAtras(48));
  assert.equal(await toca(), 'Tres');
});

test('mientras está entrenando sigue tocando ese día', async () => {
  const [uno] = await cargarRutina('Uno', 'Dos');
  await entreno(uno, horasAtras(1), { fin: null });
  assert.equal(await toca(), 'Uno');
  assert.equal((await rutina()).loDeHoy, null);
  assert.deepEqual(await hechos(), [null, null]);
});

test('una sesión libre no cambia el día que toca', async () => {
  const [uno] = await cargarRutina('Uno', 'Dos', 'Tres');
  await entreno(uno, horasAtras(72));
  await entreno(null, horasAtras(48));
  assert.equal(await toca(), 'Dos');
});

test('con una rutina nueva arranca por el primer día', async () => {
  const [uno] = await cargarRutina('Uno', 'Dos');
  await entreno(uno, horasAtras(48));
  await db.query('update rutinas set activa = false where socio_id = $1', [socio]);
  await cargarRutina('Nuevo uno', 'Nuevo dos');
  assert.equal(await toca(), 'Nuevo uno');
});

test('"ya entrenó hoy" va con el reloj del gimnasio', async () => {
  const [uno] = await cargarRutina('Uno', 'Dos');
  const { rows } = await db.query(`select date_trunc('day', now() at time zone $1) at time zone $1 as medianoche`, [ZONA]);
  const medianoche = rows[0].medianoche.getTime();
  await entreno(uno, new Date(medianoche - 1000));
  assert.equal((await rutina()).loDeHoy, null);
  const primero = await entreno(uno, new Date(medianoche));
  assert.equal((await rutina()).loDeHoy, primero);
  const segundo = await entreno(uno, new Date(medianoche + 1000));
  assert.equal((await rutina()).loDeHoy, segundo); // si hizo dos, va el último
});

test('de cada día dice cuándo lo hizo esta semana, de lunes a domingo', async () => {
  const [uno, dos, tres] = await cargarRutina('Uno', 'Dos', 'Tres', 'Cuatro');
  await entreno(uno, new Date(momento(0).getTime() - 1)); // el domingo anterior, un instante antes del lunes
  await entreno(dos, momento(0));
  await entreno(tres, new Date(momento(7).getTime() - 1));
  assert.deepEqual(await hechos(), [null, 0, 6, null]);
});

test('si hizo el mismo día dos veces en la semana, va la última', async () => {
  const [uno, dos] = await cargarRutina('Uno', 'Dos');
  await entreno(uno, momento(3, 9));
  await entreno(uno, momento(1, 9));
  await entreno(dos, momento(2, 9));
  assert.deepEqual(await hechos(), [3, 2]);
});

test('si completó la rutina en la semana, le toca de nuevo un día que ya hizo', async () => {
  const [uno, dos] = await cargarRutina('Uno', 'Dos');
  await entreno(uno, momento(0, 9));
  await entreno(dos, momento(1, 9));
  assert.equal(await toca(), 'Uno');
  assert.deepEqual(await hechos(), [0, 1]);
});

test('una sesión libre no marca ningún día', async () => {
  await cargarRutina('Uno', 'Dos');
  await entreno(null, momento(hoy));
  assert.deepEqual(await hechos(), [null, null]);
});

test('trae los ejercicios en el orden del instructor y suma las series al músculo principal', async () => {
  const [uno, dos] = await cargarRutina('Uno', 'Dos');
  await planificar(uno, 3, 3, 'espalda', ['trapecio']);
  await planificar(uno, 1, 3, 'biceps', ['antebrazos']);
  await planificar(uno, 2, 4, 'espalda', ['biceps']);
  await planificar(dos, 4, 5, 'pecho', []); // el de otro día no se mezcla
  const [{ ejercicios, musculos }, otroDia] = (await rutina()).dias;
  const resumir = (lista) => lista.map(({ nombre, series }) => [nombre.slice(0, 11), series.length]);
  assert.deepEqual(resumir(otroDia.ejercicios), [['Ejercicio 4', 5]]);
  assert.deepEqual(resumir(ejercicios), [['Ejercicio 1', 3], ['Ejercicio 2', 4], ['Ejercicio 3', 3]]);
  assert.deepEqual(musculos, [
    { musculo: 'espalda', series: 7 },
    { musculo: 'biceps', series: 3 },
    { musculo: 'antebrazos', series: 0 },
    { musculo: 'trapecio', series: 0 },
  ]);
});

test('de cada ejercicio trae las repeticiones, sus músculos, el dibujo y la nota', async () => {
  const [dia] = await cargarRutina('Uno');
  await planificar(dia, 1, 2, 'cuadriceps', ['gluteos', 'lumbares'], { notas: 'La espalda firme.' });
  const distintas = await planificar(dia, 2, 3, 'gemelos', [], { peso_sugerido_kg: 40 });
  for (const [numero, reps] of [[2, 10], [1, 12], [3, 8]]) {
    await agregar('rutina_series', { gimnasio_id: gimnasio.id, rutina_ejercicio_id: distintas, numero, reps_min: reps, reps_max: reps });
  }
  await db.query(`update ejercicios set movimiento = 'gemelos-de-pie' where id = (select ejercicio_id from rutina_ejercicios where id = $1)`, [distintas]);
  const [iguales, piramide] = (await rutina()).dias[0].ejercicios;
  assert.deepEqual(iguales.series, [{ min: 8, max: 10 }, { min: 8, max: 10 }]);
  assert.deepEqual(iguales.musculos, [
    { musculo: 'cuadriceps', series: 2 },
    { musculo: 'gluteos', series: 0 },
    { musculo: 'lumbares', series: 0 },
  ]);
  assert.equal(iguales.nota, 'La espalda firme.');
  assert.deepEqual(piramide.series, [{ min: 12, max: 12 }, { min: 10, max: 10 }, { min: 8, max: 8 }]);
  assert.equal(piramide.nota, null);
  assert.equal(iguales.movimiento, null);
  assert.equal(piramide.movimiento, 'gemelos-de-pie');
  assert.deepEqual(Object.keys(piramide), ['id', 'nombre', 'series', 'musculos', 'movimiento', 'nota']); // la carga no viaja a esta pantalla
});

test('el plan de un ejercicio se lee como lo diría el instructor', () => {
  const series = (...reps) => reps.map(([min, max = min]) => ({ min, max }));
  assert.equal(describirSeries(series([8, 10], [8, 10], [8, 10], [8, 10])), '4 series de 8 a 10 repeticiones');
  assert.equal(describirSeries(series([10], [10], [10])), '3 series de 10 repeticiones');
  assert.equal(describirSeries(series([12], [10], [8])), '3 series: 12, 10 y 8 repeticiones');
  assert.equal(describirSeries(series([8, 10], [6, 8])), '2 series: 8 a 10 y 6 a 8 repeticiones');
  assert.equal(describirSeries(series([1])), '1 serie de 1 repetición');
  assert.equal(contar(1, 'ejercicio'), '1 ejercicio');
  assert.equal(contar(5, 'ejercicio'), '5 ejercicios');
});

test('desde otro gimnasio no se ve la rutina', async () => {
  await cargarRutina('Uno');
  assert.equal(await rutinaDelSocio(otro, socio), null);
});

test('los músculos de la app son los mismos que los de la base', async () => {
  const { rows } = await db.query('select musculos() as lista');
  assert.deepEqual(Object.keys(MUSCULOS).sort(), rows[0].lista.sort());
});

test('la fecha va con el reloj del gimnasio', () => {
  const fecha = new Date('2026-12-19T01:30:00Z');
  assert.equal(fechaLarga(fecha, 'America/Argentina/Buenos_Aires'), 'Viernes 18 de diciembre');
  assert.equal(fechaLarga(fecha, ZONA), 'Sábado 19 de diciembre');
});
