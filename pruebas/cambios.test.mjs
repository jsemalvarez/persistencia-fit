// Prueba lo que el instructor le cambia a alguien que está entrenando, solo por hoy o en su rutina, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, gimnasio, otro, socio } from './ayuda.mjs';

const { faltanIguales, leerCarga, proponerSerie } = await import('@/comun/entrenamiento');
const { describirCambios } = await import('@/comun/texto');
const { cargarRutina, corregirRutina, rutinaCargada } = await import('@/servidor/armar-rutina');
const { deshacerSerie, ejercicioEnCurso, empezarEntrenamiento, guardarSerie, pasarAEjercicio, terminarEntrenamiento } = await import('@/servidor/entrenamiento');
const { resumenDelEntrenamiento } = await import('@/servidor/resumen');
const { rutinaDelSocio } = await import('@/servidor/rutina');
const { ajustarCarga, cambiarEjercicio, quienesEntrenan, reemplazosDe } = await import('@/servidor/sala');

const NADIE = '00000000-0000-0000-0000-000000000000';
const OK = { ok: true };

let numero = 0;
const nuevoEjercicio = (nombre, musculo = 'pecho', deQuien = gimnasio) =>
  agregar('ejercicios', { gimnasio_id: deQuien.id, nombre: `${nombre} ${numero}`, musculo_principal: musculo, musculos_secundarios: [] });
const personal = (rol, nombre, deQuien = gimnasio) =>
  agregar('staff', { gimnasio_id: deQuien.id, rol, nombre, apellido: 'Prueba', email: `${nombre.toLowerCase()}.cambios${numero}@example.com` });

let instructor;
let press; // los dos del día
let remo;
let fondos; // para poner en lugar del press
let rutina;
let sesion;
beforeEach(async () => {
  numero += 1;
  [press, remo, fondos] = [await nuevoEjercicio('Press'), await nuevoEjercicio('Remo', 'espalda'), await nuevoEjercicio('Fondos')];
  instructor = await personal('instructor', 'Diego');
  await empezar();
});

const plan = (ejercicio, datos) => ({ ejercicio, series: 3, repsMin: 8, repsMax: 10, peso: 60, distintas: null, descanso: 90, nota: null, ...datos });
const dias = (delPress) => [{ nombre: 'Empuje', ejercicios: [plan(press, { nota: 'Despacio', ...delPress }), plan(remo)] }];
const PIRAMIDE = { series: 3, repsMin: 6, repsMax: 10, peso: null, distintas: [[10, 40], [8, 50], [6, 60]].map(([reps, peso]) => ({ repsMin: reps, repsMax: reps, peso })) };
/** Le carga una rutina y arranca con el primer día. Lo que estaba haciendo se cierra. */
async function empezar(delPress) {
  rutina = (await cargarRutina(gimnasio, instructor, socio, dias(delPress))).id;
  sesion = (await empezarEntrenamiento(gimnasio, socio, (await rutinaDelSocio(gimnasio, socio)).dias[0].id)).id;
}

const hacer = (ejercicio, numero, reps = 8, peso = 60) => guardarSerie(gimnasio, socio, { ejercicio, numero, serie: { reps, peso } });
const ajustar = (peso, { ejercicio = press, serie = 1, siempre = false, quien = instructor, enCual = gimnasio, en = sesion } = {}) =>
  ajustarCarga(enCual, quien, { sesion: en, ejercicio, siempre }, serie, peso);
const cambiar = (nuevo, { ejercicio = press, siempre = false, quien = instructor, enCual = gimnasio, en = sesion } = {}) =>
  cambiarEjercicio(enCual, quien, { sesion: en, ejercicio, siempre }, nuevo);

const quien = (id) => ({ [press]: 'Press', [remo]: 'Remo', [fondos]: 'Fondos' })[id] ?? id;
const pesos = (series) => series.map(({ peso }) => peso);
const ver = (ejercicio = press) => ejercicioEnCurso(gimnasio, socio, ejercicio);
/** Los pesos que le tocan hoy en ese ejercicio. */
const hoy = async (ejercicio) => pesos((await ver(ejercicio)).series);
/** La rutina que le queda, como la ve quien la arma: 'Press 60 60 60'. */
const enSuRutina = async () => (await rutinaCargada(gimnasio, socio)).dias[0].ejercicios.map(({ id, series }) => [quien(id), ...pesos(series)].join(' '));
/** Su día, como lo ve el socio en la lista: 'Press 1/3'. */
const lista = async () => {
  const { dias, enCurso } = await rutinaDelSocio(gimnasio, socio);
  return dias[0].ejercicios.map(({ id, series }, i) => `${quien(id)} ${enCurso ? `${enCurso.hechas[i]}/` : ''}${series.length}`);
};
/** Con qué arranca la serie que sigue. */
const propone = async (ejercicio) => {
  const { series, hechas, ultima } = await ver(ejercicio);
  return proponerSerie(series, hechas, ultima).peso;
};
const ficha = async () => (await quienesEntrenan(gimnasio, socio)).ficha;
const enLaSala = async () => (await quienesEntrenan(gimnasio)).gente.find(({ id }) => id === socio);
const copias = async () => (await db.query('select count(*)::int as cuantas from rutina_dias where rutina_id = $1 and orden is null', [rutina])).rows[0].cuantas;

test('la carga solo por hoy vale para las que faltan, y la rutina queda igual', async () => {
  await hacer(press, 1);
  assert.deepEqual(await ajustar(65, { serie: 2 }), OK);
  assert.deepEqual(await hoy(press), [60, 65, 65]);
  assert.deepEqual(await hoy(remo), [60, 60, 60]);
  assert.equal(await propone(press), 65);
  assert.equal((await ver()).nota, 'Despacio');
  assert.deepEqual(await enSuRutina(), ['Press 60 60 60', 'Remo 60 60 60']);
  assert.equal(describirCambios(await ver()), 'Diego ajustó la carga');
  assert.equal(describirCambios(await ver(remo)), '');

  const carla = await personal('admin', 'Carla');
  assert.deepEqual(await ajustar(62.5, { serie: 2, quien: carla }), OK);
  assert.deepEqual([await hoy(press), (await ficha()).ajusto, await copias()], [[60, 62.5, 62.5], 'Carla', 1]);

  await terminarEntrenamiento(gimnasio, socio);
  await empezarEntrenamiento(gimnasio, socio, (await rutinaDelSocio(gimnasio, socio)).dias[0].id);
  assert.deepEqual(await hoy(press), [60, 60, 60]); // la próxima vez, como siempre
});

test('la carga en su rutina queda para la próxima, en todas las series', async () => {
  await hacer(press, 1);
  assert.deepEqual(await ajustar(65, { siempre: true }), OK);
  assert.deepEqual([await hoy(press), await enSuRutina()], [[60, 65, 65], ['Press 65 65 65', 'Remo 60 60 60']]);
});

test('la que sigue arranca con la carga nueva, aunque viniera usando otra', async () => {
  await hacer(press, 1, 8, 50);
  assert.equal(await propone(press), 50);
  await ajustar(60); // la misma que tenía en la rutina: igual es un cambio para quien venía con 50
  assert.equal(await propone(press), 60);
  await hacer(press, 2, 8, 62.5);
  assert.equal(await propone(press), 62.5); // y si después la cambia el socio, sigue con la suya
});

test('con series distintas cambia solo la que sigue, y si ya la hizo avisa', async () => {
  await empezar(PIRAMIDE);
  await hacer(press, 1, 10, 40);
  assert.deepEqual(await ajustar(52.5, { serie: 2 }), OK);
  assert.deepEqual([await hoy(press), await enSuRutina()], [[40, 52.5, 60], ['Press 40 50 60', 'Remo 60 60 60']]);
  assert.deepEqual(await ajustar(55, { serie: 2, siempre: true }), OK);
  assert.deepEqual([await hoy(press), await enSuRutina()], [[40, 55, 60], ['Press 40 55 60', 'Remo 60 60 60']]);
  await hacer(press, 2, 8, 55);
  for (const siempre of [false, true]) assert.deepEqual(await ajustar(99, { serie: 2, siempre }), { error: 'ya_la_hizo' }); // mientras tenía la hoja abierta
  assert.deepEqual([await hoy(press), await enSuRutina()], [[40, 55, 60], ['Press 40 55 60', 'Remo 60 60 60']]);
  assert.deepEqual((await ver()).series.map(({ min }) => min), [10, 8, 6]);
});

test('si ya hizo todas, la carga se puede dejar solo en su rutina, y lo de hoy no se mueve', async () => {
  for (const serie of [1, 2, 3]) await hacer(press, serie);
  assert.deepEqual(await ajustar(65, { serie: 3 }), { error: 'ya_la_hizo' });
  assert.deepEqual(await ajustar(65, { serie: 3, siempre: true }), OK);
  assert.deepEqual([await hoy(press), await enSuRutina()], [[60, 60, 60], ['Press 65 65 65', 'Remo 60 60 60']]);
  assert.equal((await ver()).ajusto, null);
});

test('la ficha dice qué se puede guardar en su rutina', async () => {
  const puede = async () => (await ficha()).enSuRutina;
  assert.deepEqual(await puede(), { carga: true, ejercicio: true });
  await cambiar(fondos);
  assert.deepEqual(await puede(), { carga: false, ejercicio: true }); // hoy hace otro: la carga de ese no está en la rutina
  assert.deepEqual(await ajustar(20, { ejercicio: fondos, siempre: true }), { error: 'rutina' });
  assert.deepEqual(await hoy(fondos), [null, null, null]); // no quedó a medias
  assert.deepEqual(await ajustar(20, { ejercicio: fondos }), OK);

  await empezar(PIRAMIDE);
  assert.deepEqual(await puede(), { carga: true, ejercicio: true });
  for (const [i, { reps, peso }] of [{ reps: 10, peso: 40 }, { reps: 8, peso: 50 }, { reps: 6, peso: 60 }].entries()) await hacer(press, i + 1, reps, peso);
  assert.deepEqual(await puede(), { carga: false, ejercicio: true }); // ya no hay cuál de las tres cambiar
});

test('otro ejercicio solo por hoy va en el mismo lugar, sin el peso ni la nota del que tenía', async () => {
  assert.deepEqual(await cambiar(fondos), OK);
  assert.deepEqual([await lista(), await enSuRutina()], [['Fondos 0/3', 'Remo 0/3'], ['Press 60 60 60', 'Remo 60 60 60']]);
  const nuevo = await ver(fondos);
  assert.deepEqual([nuevo.series, nuevo.nota], [Array(3).fill({ min: 8, max: 10, peso: null }), null]);
  assert.equal(describirCambios(nuevo), `Diego lo puso en lugar de press ${numero}`);
  assert.equal((await enLaSala()).ejercicio.id, fondos);
  assert.equal((await ver(press)).id, fondos); // si su celular pregunta por el de antes, trae el nuevo

  assert.deepEqual(await hacer(press, 1), { error: 'ejercicio' }); // todavía lo tenía en la pantalla
  assert.deepEqual(await hacer(fondos, 1, 8, 20), OK);
  const { enCurso } = await rutinaDelSocio(gimnasio, socio);
  assert.deepEqual([enCurso.descanso.ejercicio, enCurso.descanso.dura], [fondos, 90]); // el descanso sí pasa
  await terminarEntrenamiento(gimnasio, socio);
  assert.deepEqual(await lista(), ['Press 3', 'Remo 3']);
});

test('si ya hizo alguna serie, esas quedan y con el nuevo hace las que le faltan', async () => {
  await hacer(press, 1);
  assert.deepEqual(await cambiar(fondos), OK);
  assert.deepEqual(await lista(), ['Press 1/1', 'Fondos 0/2', 'Remo 0/3']);
  assert.deepEqual(await hacer(press, 2), { error: 'ejercicio' }); // todavía la tenía en la pantalla
  const { reemplazo, hechas } = await ver(press);
  assert.deepEqual([reemplazo, hechas.length], [{ id: fondos, nombre: `Fondos ${numero}`, quien: 'Diego' }, 1]);
  assert.equal((await enLaSala()).ejercicio.id, fondos);
  await hacer(fondos, 1, 12, null);
  await hacer(fondos, 2, 12, null);
  assert.equal((await ver(press)).reemplazo, null); // ya lo terminó
  await terminarEntrenamiento(gimnasio, socio);
  const { ejercicios } = await resumenDelEntrenamiento(gimnasio, socio, sesion);
  assert.deepEqual(ejercicios.map(({ hechas }) => hechas.length), [1, 2]);
});

test('si vuelve al que tenía, vuelve con su peso y su nota, en las que le faltan', async () => {
  await cambiar(fondos);
  assert.deepEqual(await cambiar(press, { ejercicio: fondos }), OK);
  const { series, nota, cambio } = await ver(press);
  assert.deepEqual([pesos(series), nota, cambio], [[60, 60, 60], 'Despacio', null]);
  assert.deepEqual(await lista(), ['Press 0/3', 'Remo 0/3']);

  await hacer(press, 1);
  await ajustar(70, { serie: 2 });
  await cambiar(fondos);
  await hacer(fondos, 1, 12, null);
  assert.deepEqual(await cambiar(press, { ejercicio: fondos }), OK);
  assert.deepEqual(await lista(), ['Press 1/2', 'Fondos 1/1', 'Remo 0/3']);
  assert.deepEqual([await hoy(press), (await ver(press)).ajusto], [[60, 60], null]); // con la de su rutina, no con la que le habían ajustado
  await cambiar(remo, { ejercicio: press }); // el remo ya está: no se junta
  assert.deepEqual(await lista(), ['Press 1/2', 'Fondos 1/1', 'Remo 0/3']);
});

test('otro ejercicio en su rutina queda con las mismas series, para que las cargue de nuevo', async () => {
  await empezar({ ...PIRAMIDE, nota: 'Despacio' });
  await hacer(press, 1, 10, 40);
  assert.deepEqual(await cambiar(fondos, { siempre: true }), OK);
  assert.deepEqual(await lista(), ['Press 1/1', 'Fondos 0/2', 'Remo 0/3']);
  const [{ id, series, nota, descanso }] = (await rutinaCargada(gimnasio, socio)).dias[0].ejercicios;
  assert.deepEqual([id, series, nota, descanso], [fondos, [10, 8, 6].map((reps) => ({ min: reps, max: reps, peso: null })), null, 90]);

  assert.deepEqual(await cambiar(press, { ejercicio: fondos, siempre: true }), OK); // se arrepiente
  assert.deepEqual(await enSuRutina(), ['Press   ', 'Remo 60 60 60']);
  assert.deepEqual(await lista(), ['Press 1/3', 'Remo 0/3']);
});

test('uno que cambió solo por hoy se puede dejar después en su rutina', async () => {
  const aperturas = await nuevoEjercicio('Aperturas');
  await cambiar(fondos);
  assert.deepEqual(await cambiar(aperturas, { ejercicio: fondos, siempre: true }), OK);
  assert.equal((await ver(aperturas)).cambio.enLugarDe, `Press ${numero}`); // el que tenía, no el del medio
  assert.deepEqual(await enSuRutina(), [`${aperturas}   `, 'Remo 60 60 60']);
  for (const serie of [1, 2, 3]) await hacer(aperturas, serie, 8, 10);
  assert.deepEqual(await cambiar(fondos, { ejercicio: aperturas }), { error: 'ya_la_hizo' });
  assert.deepEqual(await cambiar(fondos, { ejercicio: aperturas, siempre: true }), OK);
  assert.deepEqual([await lista(), await enSuRutina()], [[`${aperturas} 3/3`, 'Remo 0/3'], ['Fondos   ', 'Remo 60 60 60']]);
});

test('ofrece los del mismo músculo que no están en ese día, y primero el que tenía', async () => {
  const ajeno = await nuevoEjercicio('Ajeno', 'pecho', otro);
  const opciones = async (ejercicio) => {
    const { musculo, ejercicios } = await reemplazosDe(gimnasio, sesion, ejercicio);
    assert.ok(!ejercicios.some(({ id }) => [ejercicio, remo, ajeno].includes(id)));
    const { rows } = await db.query('select count(*)::int as otros from ejercicios where id = any($1) and musculo_principal <> $2', [ejercicios.map(({ id }) => id), musculo]);
    assert.equal(rows[0].otros, 0);
    return ejercicios;
  };
  assert.ok((await opciones(press)).some(({ id, tenia }) => id === fondos && !tenia));
  await cambiar(fondos);
  assert.deepEqual((await opciones(fondos))[0], { id: press, nombre: `Press ${numero}`, tenia: true });
  await hacer(fondos, 1);
  await cambiar(press, { ejercicio: fondos });
  assert.ok(!(await opciones(press)).some(({ id }) => id === fondos)); // ya hizo una serie: hoy está en el día
  for (const [enCual, en, ejercicio] of [[gimnasio, sesion, fondos.replace(/^./, 'g')], [gimnasio, NADIE, press], [otro, sesion, press]]) {
    assert.equal(await reemplazosDe(enCual, en, ejercicio), null);
  }
});

test('no pone uno que ya está en el día, ni uno de otro gimnasio', async () => {
  const ajeno = await nuevoEjercicio('Ajeno', 'pecho', otro);
  for (const siempre of [false, true]) {
    for (const ya of [remo, press]) assert.deepEqual(await cambiar(ya, { siempre }), { error: 'ya_esta' });
    for (const no of [ajeno, NADIE]) assert.deepEqual(await cambiar(no, { siempre }), { error: 'ejercicio' });
  }
  await cambiar(fondos);
  assert.deepEqual(await cambiar(press, { ejercicio: remo }), { error: 'ya_esta' }); // hoy no está, pero es de ese día: volvería a estar mañana
  assert.deepEqual(await enSuRutina(), ['Press 60 60 60', 'Remo 60 60 60']);
});

test('lo cambia solo el equipo de ese gimnasio', async () => {
  const deOtro = await personal('instructor', 'Otro', otro);
  const recepcion = await personal('recepcion', 'Rita');
  for (const accion of [(datos) => ajustar(65, datos), (datos) => cambiar(fondos, datos)]) {
    assert.deepEqual(await accion({ quien: deOtro, enCual: otro }), { error: 'no_existe' });
    for (const quien of [deOtro, recepcion, socio]) await assert.rejects(accion({ quien }), { code: '42501' });
    for (const en of [NADIE, 'cualquier cosa']) assert.deepEqual(await accion({ en }), { error: 'no_existe' });
    assert.deepEqual(await accion({ ejercicio: fondos }), { error: 'no_existe' }); // no lo está haciendo
  }
  assert.deepEqual([await lista(), await hoy(press), await copias()], [['Press 0/3', 'Remo 0/3'], [60, 60, 60], 0]);
});

test('si termina mientras lo están cambiando, se puede guardar solo en su rutina', async () => {
  await hacer(press, 1);
  await terminarEntrenamiento(gimnasio, socio);
  assert.deepEqual(await ajustar(65), { error: 'ya_la_hizo' });
  assert.deepEqual(await cambiar(fondos), { error: 'ya_la_hizo' });
  assert.deepEqual(await ajustar(65, { siempre: true }), OK);
  assert.deepEqual(await enSuRutina(), ['Press 65 65 65', 'Remo 60 60 60']);
  assert.deepEqual(await cambiar(fondos, { siempre: true }), OK);
  assert.deepEqual([await enSuRutina(), await copias()], [['Fondos   ', 'Remo 60 60 60'], 0]);
});

test('si le corrigen la rutina después, hoy sigue con lo que ya le cambiaron', async () => {
  await ajustar(65);
  await corregirRutina(gimnasio, instructor, socio, rutina, [{ nombre: 'Empuje', ejercicios: [plan(remo, { peso: 70 })] }]);
  assert.deepEqual([await lista(), await hoy(press), await hoy(remo)], [['Press 0/3', 'Remo 0/3'], [65, 65, 65], [60, 60, 60]]);
  assert.deepEqual(await ajustar(80, { siempre: true }), { error: 'rutina' });
  assert.deepEqual([await hoy(press), await enSuRutina()], [[65, 65, 65], ['Remo 70 70 70']]);
  assert.equal((await enLaSala()).series, 3);

  await cargarRutina(gimnasio, instructor, socio, dias()); // si le cargan otra, ese entrenamiento ya no sigue
  assert.deepEqual(await ajustar(80, { siempre: true }), { error: 'rutina' });
  assert.deepEqual(await enSuRutina(), ['Press 60 60 60', 'Remo 60 60 60']);
});

test('si no hizo ninguna serie, no queda nada guardado de ese día', async () => {
  await ajustar(65);
  await cambiar(fondos);
  assert.equal(await copias(), 1);
  await terminarEntrenamiento(gimnasio, socio);
  assert.equal(await copias(), 0);
  assert.deepEqual(await lista(), ['Press 3', 'Remo 3']);
});

test('dos a la vez no se pisan, ni con el socio que marca una serie', async () => {
  const carla = await personal('admin', 'Carla');
  assert.deepEqual(await Promise.all([ajustar(65), ajustar(70, { ejercicio: remo, quien: carla }), hacer(press, 1)]), [OK, OK, OK]);
  assert.deepEqual([(await hoy(press)).slice(1), await hoy(remo), await copias()], [[65, 65], [70, 70, 70], 1]);
  const dos = await Promise.all([cambiar(fondos), cambiar(await nuevoEjercicio('Aperturas'), { quien: carla })]);
  assert.equal((await lista()).length, 3, JSON.stringify(dos));
  assert.equal((await lista())[0], 'Press 1/1');
});

test('deshacer y "Lo hago después" siguen andando con lo cambiado', async () => {
  await hacer(press, 1);
  await cambiar(fondos);
  await pasarAEjercicio(gimnasio, socio, remo);
  await hacer(remo, 1);
  assert.equal((await ver(remo)).otro, fondos);
  assert.deepEqual(await deshacerSerie(gimnasio, socio, press, 1), OK);
  assert.deepEqual(await lista(), ['Press 0/1', 'Fondos 0/2', 'Remo 1/3']);
});

test('la versión cambia si el instructor toca algo, y no sola', async () => {
  const version = async (ejercicio) => (await ver(ejercicio)).version;
  const [delPress, delRemo] = [await version(press), await version(remo)];
  assert.equal(await version(press), delPress);
  await ajustar(65);
  assert.notEqual(await version(press), delPress);
  assert.equal(await version(remo), delRemo);
});

test('la carga que escribe el instructor es de más de cero', () => {
  assert.deepEqual(leerCarga('62,5'), { peso: 62.5 });
  assert.deepEqual(leerCarga(60.004), { peso: 60 });
  for (const mal of ['', '0', 0.001, 1000, 'mucho', null, {}]) assert.ok('error' in leerCarga(mal), String(mal));
});

test('mira si a las que faltan les toca lo mismo', () => {
  const plan = [40, 50, 50].map((peso) => ({ min: 8, max: 8, peso }));
  const hizo = (cuantas) => Array(cuantas).fill({ reps: 8, peso: 40 });
  assert.deepEqual([0, 1, 2, 3].map((cuantas) => faltanIguales(plan, hizo(cuantas))), [false, true, true, true]);
});
