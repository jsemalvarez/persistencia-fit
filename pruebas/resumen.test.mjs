// Prueba el resumen de un entrenamiento terminado, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, gimnasio, otro, socio } from './ayuda.mjs';

const { abreviarHechas, contarDias, leerHechas } = await import('@/comun/texto');
const { cargarRutina, corregirRutina } = await import('@/servidor/armar-rutina');
const { empezarEntrenamiento, guardarSerie, terminarEntrenamiento } = await import('@/servidor/entrenamiento');
const { resumenDelEntrenamiento } = await import('@/servidor/resumen');
const { rutinaDelSocio } = await import('@/servidor/rutina');

let numero = 0;
const nuevoEjercicio = () =>
  agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: `Para el resumen ${++numero}`, musculo_principal: 'pecho', musculos_secundarios: ['triceps'] });

let instructor;
let press;
let remo;
let rutina; // el id
let empuje; // el id de su primer día
beforeEach(async () => {
  [press, remo] = [await nuevoEjercicio(), await nuevoEjercicio()];
  instructor = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'instructor', nombre: 'Diego', apellido: 'Prueba', email: `resumen${numero}@example.com` });
  rutina = (await cargarRutina(gimnasio, instructor, socio, DIAS())).id;
  empuje = (await rutinaDelSocio(gimnasio, socio)).dias[0].id;
});

const plan = (ejercicio) => ({ ejercicio, series: 3, repsMin: 8, repsMax: 10, peso: 60, distintas: null, descanso: 90, nota: null });
const DIAS = () => [
  { nombre: 'Empuje', ejercicios: [plan(press), plan(remo)] },
  { nombre: 'Tirón', ejercicios: [plan(remo)] },
];
const empezar = () => empezarEntrenamiento(gimnasio, socio, empuje);
const hacer = (ejercicio, numero, reps = 8, peso = 60) => guardarSerie(gimnasio, socio, { ejercicio, numero, serie: { reps, peso } });
const terminar = () => terminarEntrenamiento(gimnasio, socio);
const ver = (sesion, cual = socio, donde = gimnasio) => resumenDelEntrenamiento(donde, cual, sesion);
/** Como si hubiera empezado hace esos minutos. */
const empezoHace = (minutos) => db.query('update sesiones set inicio = now() - make_interval(secs => $2) where socio_id = $1 and fin is null', [socio, minutos * 60]);

test('al terminar devuelve cuál fue, y el resumen tiene lo que hizo, en el orden en que lo hizo', async () => {
  const { id } = await empezar();
  await empezoHace(54);
  await hacer(remo, 1, 10, null);
  await hacer(press, 1, 8, 60);
  await hacer(press, 2, 7, 62.5);
  await hacer(remo, 2, 9, null);
  assert.equal(await ver(id), null); // todavía está abierto
  assert.deepEqual(await terminar(), { id });
  const { inicio, ...resumen } = await ver(id);
  assert.ok(Math.abs(Date.now() - inicio - 54 * 60_000) < 20_000);
  const musculos = [{ musculo: 'pecho', series: 2 }, { musculo: 'triceps', series: 0 }];
  assert.deepEqual(resumen, {
    dia: 'Empuje',
    esDeHoy: true,
    minutos: 54,
    ejercicios: [
      { id: remo, nombre: `Para el resumen ${numero}`, movimiento: null, musculos, hechas: [{ reps: 10, peso: null }, { reps: 9, peso: null }] },
      { id: press, nombre: `Para el resumen ${numero - 1}`, movimiento: null, musculos, hechas: [{ reps: 8, peso: 60 }, { reps: 7, peso: 62.5 }] },
    ],
  });
});

test('van solo los ejercicios que hizo, aunque después le cambien la rutina', async () => {
  const { id } = await empezar();
  await hacer(press, 1);
  await terminar();
  const antes = await ver(id);
  assert.deepEqual(antes.ejercicios.map(({ id }) => id), [press]);
  await corregirRutina(gimnasio, instructor, socio, rutina, [{ nombre: 'Otra cosa', ejercicios: [plan(remo)] }]);
  assert.deepEqual((await ver(id)).ejercicios, antes.ejercicios);
});

test('uno muy corto cuenta como un minuto', async () => {
  const { id } = await empezar();
  await hacer(press, 1);
  await terminar();
  assert.equal((await ver(id)).minutos, 1);
});

test('si no quedó nada guardado, al terminar no hay resumen para ver', async () => {
  assert.deepEqual(await terminar(), { id: null }); // no estaba entrenando
  const { id } = await empezar();
  assert.deepEqual(await terminar(), { id: null }); // no hizo ninguna serie
  assert.equal(await ver(id), null);
  await empezar();
  await hacer(press, 1);
  await terminar();
  assert.deepEqual(await terminar(), { id: null }); // ya lo había cerrado
});

test('si se cerró solo, el resumen queda igual para verlo después, y dice que no fue hoy', async () => {
  const { id } = await empezar();
  await hacer(press, 1);
  await db.query(`update sesiones set inicio = inicio - interval '26 hours' where id = $1`, [id]);
  await db.query(`update series set registrada_en = registrada_en - interval '25 hours' where sesion_id = $1`, [id]);
  assert.deepEqual(await terminar(), { id: null });
  const { esDeHoy, minutos } = await ver(id);
  assert.deepEqual([esDeHoy, minutos], [false, 60]);
});

test('nadie ve el de otro', async () => {
  const { id } = await empezar();
  await hacer(press, 1);
  await terminar();
  const nora = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Nora', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  assert.equal(await ver(id, nora), null);
  assert.equal(await ver(id, socio, otro), null);
  for (const nada of ['00000000-0000-0000-0000-000000000000', 'nada', '']) assert.equal(await ver(nada), null);
});

const hechas = (...series) => series.map(([peso, reps]) => ({ peso, reps }));

test('lo que trabajó se lee en corto', () => {
  assert.equal(abreviarHechas(hechas([60, 8], [60, 8], [60, 8], [60, 8])), '4s x 8r x 60kg');
  assert.equal(abreviarHechas(hechas([130, 8], [110, 12], [120, 10])), '3s x 8-12r x 110-130kg');
  assert.equal(abreviarHechas(hechas([null, 12], [null, 9])), '2s x 9-12r');
  assert.equal(abreviarHechas(hechas([42.5, 8], [null, 8])), '2s x 8r x 0-42,5kg');
});

test('y el lector de pantalla lo dice entero', () => {
  assert.equal(leerHechas(hechas([60, 8], [62.5, 10])), '2 series de 8 a 10 repeticiones con 60 a 62,5 kilos');
  assert.equal(leerHechas(hechas([null, 12])), '1 serie de 12 repeticiones');
  assert.equal(leerHechas(hechas([1, 1])), '1 serie de 1 repetición con 1 kilo');
});

test('los días que vino, de los que marca su rutina', () => {
  assert.deepEqual([[2, 3], [3, 3], [1, 1], [0, 3], [4, 3], [1, null], [2, null]].map((caso) => contarDias(...caso)), [
    '2 de 3 días', '3 de 3 días', '1 de 1 día', '0 de 3 días', '4 días', '1 día', '2 días',
  ]);
});
