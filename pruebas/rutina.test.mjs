// Prueba qué día le toca al socio, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agregar, db, gimnasio, otro, socio, ZONA } from './ayuda.mjs';

const { diaQueToca } = await import('@/servidor/rutina');
const { fechaLarga } = await import('@/comun/fecha');
const { MUSCULOS } = await import('@/comun/musculos');

/** Le carga una rutina con esos días, sin ejercicios. Devuelve el id de cada día. */
async function cargarRutina(...nombres) {
  const rutina = await agregar('rutinas', { gimnasio_id: gimnasio.id, socio_id: socio, dias_por_semana: 3, desde: '2026-01-01' });
  const dias = [];
  for (const [i, nombre] of nombres.entries()) {
    dias.push(await agregar('rutina_dias', { gimnasio_id: gimnasio.id, rutina_id: rutina, orden: i + 1, nombre }));
  }
  return dias;
}

const horasAtras = (horas) => new Date(Date.now() - horas * 3_600_000);
const entreno = (dia, inicio, cambios) =>
  agregar('sesiones', { gimnasio_id: gimnasio.id, socio_id: socio, rutina_dia_id: dia, inicio, fin: inicio, ...cambios });
const toca = async () => (await diaQueToca(gimnasio, socio))?.nombre;

test('sin rutina no hay día que toque', async () => {
  assert.equal(await diaQueToca(gimnasio, socio), null);
});

test('la primera vez toca el primer día', async () => {
  await cargarRutina('Uno', 'Dos', 'Tres');
  assert.deepEqual(await diaQueToca(gimnasio, socio), { nombre: 'Uno', ejercicios: 0, musculos: [], yaEntrenoHoy: false });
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
  const { nombre, yaEntrenoHoy } = await diaQueToca(gimnasio, socio);
  assert.deepEqual({ nombre, yaEntrenoHoy }, { nombre: 'Uno', yaEntrenoHoy: false });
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
  assert.equal((await diaQueToca(gimnasio, socio)).yaEntrenoHoy, false);
  await entreno(uno, new Date(medianoche));
  assert.equal((await diaQueToca(gimnasio, socio)).yaEntrenoHoy, true);
});

test('cuenta los ejercicios y suma las series al músculo principal', async () => {
  const [dia] = await cargarRutina('Uno');
  const planificar = async (orden, series, principal, secundarios) => {
    const ejercicio = await agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: `Ejercicio ${orden}`, musculo_principal: principal, musculos_secundarios: secundarios });
    await agregar('rutina_ejercicios', { gimnasio_id: gimnasio.id, rutina_dia_id: dia, ejercicio_id: ejercicio, orden, series_objetivo: series, reps_min: 8, reps_max: 10 });
  };
  await planificar(1, 3, 'biceps', ['antebrazos']);
  await planificar(2, 4, 'espalda', ['biceps']);
  await planificar(3, 3, 'espalda', ['trapecio']);
  const { ejercicios, musculos } = await diaQueToca(gimnasio, socio);
  assert.equal(ejercicios, 3);
  assert.deepEqual(musculos, [
    { musculo: 'espalda', series: 7 },
    { musculo: 'biceps', series: 3 },
    { musculo: 'antebrazos', series: 0 },
    { musculo: 'trapecio', series: 0 },
  ]);
});

test('desde otro gimnasio no se ve la rutina', async () => {
  await cargarRutina('Uno');
  assert.equal(await diaQueToca(otro, socio), null);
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
