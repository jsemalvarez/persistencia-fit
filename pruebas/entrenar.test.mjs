// Prueba el entrenamiento del socio, desde "Empezar" hasta que lo cierra, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, gimnasio, otro, socio } from './ayuda.mjs';

const { describirDescanso, leerCual, leerSerie, proponerSerie } = await import('@/comun/entrenamiento');
const { leerRutina } = await import('@/comun/rutina');
const { describirHechas, describirRepeticiones } = await import('@/comun/texto');
const { cargarRutina, corregirRutina } = await import('@/servidor/armar-rutina');
const { deshacerSerie, ejercicioEnCurso, empezarEntrenamiento, guardarSerie, pasarAEjercicio, terminarDescanso, terminarEntrenamiento } = await import('@/servidor/entrenamiento');
const { rutinaDelSocio } = await import('@/servidor/rutina');

const NADIE = '00000000-0000-0000-0000-000000000000';

let numero = 0;
const nuevoEjercicio = () =>
  agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: `Para entrenar ${++numero}`, musculo_principal: 'pecho', musculos_secundarios: ['triceps'] });

let instructor;
let press;
let remo;
let rutina; // el id
let empuje; // los id de sus dos días
let tiron;
beforeEach(async () => {
  [press, remo] = [await nuevoEjercicio(), await nuevoEjercicio()];
  instructor = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'instructor', nombre: 'Diego', apellido: 'Prueba', email: `entrenar${numero}@example.com` });
  rutina = (await cargar(DIAS())).id;
  [empuje, tiron] = (await verRutina()).dias.map(({ id }) => id);
});

const plan = (ejercicio, cambios) => ({ ejercicio, series: 2, repsMin: 8, repsMax: 10, peso: 60, distintas: null, descanso: 90, nota: null, ...cambios });
const DIAS = () => [
  { nombre: 'Empuje', ejercicios: [plan(press, { nota: 'Despacio' }), plan(remo)] },
  { nombre: 'Tirón', ejercicios: [plan(remo, { series: 3 })] },
];
const cargar = (dias) => cargarRutina(gimnasio, instructor, socio, dias);
const verRutina = (cual = socio) => rutinaDelSocio(gimnasio, cual);
/** Por dónde va, sin el descanso, que tiene la hora y se prueba aparte. */
const enCurso = async () => {
  const { enCurso } = await verRutina();
  delete enCurso?.descanso;
  return enCurso;
};
/** De a diez segundos, porque la prueba misma tarda algo. */
const redondear = (segundos) => Math.floor(segundos / 10) * 10;
/** El descanso que corre, con cuántos segundos lleva en vez de las horas. En la lista y en cualquier ejercicio tiene que ser el mismo. */
const descansando = async (enCual = press) => {
  const [{ descanso }, { enCurso }] = [await ver(enCual), await verRutina()];
  if (!descanso || !enCurso.descanso) return assert.deepEqual(descanso, enCurso.descanso) ?? null;
  const { desde, ahora, ...cual } = descanso;
  assert.deepEqual([enCurso.descanso.desde, enCurso.descanso.dura], [desde, cual.dura]);
  return { ...cual, lleva: redondear((ahora - desde) / 1000) };
};
/** De las que hizo, solo los números. */
const ver = async (ejercicio, cual = socio) => {
  const enCurso = await ejercicioEnCurso(gimnasio, cual, ejercicio);
  return enCurso && { ...enCurso, hechas: enCurso.hechas.map(({ reps, peso }) => ({ reps, peso })) };
};
const empezar = (dia = empuje, cual = socio) => empezarEntrenamiento(gimnasio, cual, dia);
const hacer = (ejercicio, numero, reps = 8, peso = 60, cual = socio) => guardarSerie(gimnasio, cual, { ejercicio, numero, serie: { reps, peso } });
const pasar = (ejercicio, cual = socio) => pasarAEjercicio(gimnasio, cual, ejercicio);
const deshacer = (ejercicio, numero) => deshacerSerie(gimnasio, socio, ejercicio, numero);
const terminar = () => terminarEntrenamiento(gimnasio, socio);
const sesiones = async () =>
  (await db.query('select id, rutina_dia_id as dia, fin from sesiones where socio_id = $1 order by inicio, fin', [socio])).rows;
/** Como si todo lo del entrenamiento abierto hubiera pasado hace esos minutos. */
const correrAtras = async (minutos) => {
  const { rows: [{ id }] } = await db.query('update sesiones set inicio = inicio - make_interval(mins => $2) where socio_id = $1 and fin is null returning id', [socio, minutos]);
  await db.query('update series set registrada_en = registrada_en - make_interval(mins => $2) where sesion_id = $1', [id, minutos]);
};
const otroSocio = () => agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Nora', apellido: 'Prueba', fecha_alta: '2026-01-01' });

test('"Empezar" abre el primer ejercicio, con lo que puso el instructor y sin nada hecho', async () => {
  assert.equal(await enCurso(), null);
  assert.equal(await ver(press), null); // todavía no empezó
  const { id: sesion } = await empezar();
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [0, 0], sigue: 0 });
  const { version, ...ejercicio } = await ver(press);
  assert.match(version, /^\w{32}$/);
  assert.deepEqual(ejercicio, {
    sesion,
    id: press,
    nombre: `Para entrenar ${numero - 1}`,
    series: Array(2).fill({ min: 8, max: 10, peso: 60 }),
    musculos: [{ musculo: 'pecho', series: 2 }, { musculo: 'triceps', series: 0 }],
    movimiento: null,
    nota: 'Despacio',
    hechas: [],
    ultima: [],
    mejor: null,
    otro: remo,
    descanso: null,
    cambio: null, // nadie le cambió nada
    ajusto: null,
    reemplazo: null,
  });
});

test('puede hacer otro día que el que le toca, y el que tocaba queda para la próxima', async () => {
  await empezar(tiron);
  assert.deepEqual(await enCurso(), { dia: 1, hechas: [0], sigue: 0 });
  assert.equal(await ver(press), null); // ese ejercicio no es de este día
  await hacer(remo, 1);
  await terminar();
  assert.equal((await verRutina()).toca, 0);
});

test('si toca "Empezar" dos veces queda un solo entrenamiento, el primero', async () => {
  const [uno, dos] = await Promise.all([empezar(empuje), empezar(empuje)]);
  assert.deepEqual(uno, dos);
  assert.deepEqual(await empezar(tiron), uno);
  assert.equal((await sesiones()).length, 1);
});

test('no empieza con un día que no es de su rutina, ni sin rutina, ni desde otro gimnasio', async () => {
  const nora = await otroSocio();
  for (const [dia, cual] of [[empuje, nora], [NADIE], ['nada'], ['']]) {
    assert.deepEqual(await empezar(dia, cual), { error: 'no_existe' }, `${dia} ${cual}`);
  }
  assert.deepEqual(await empezarEntrenamiento(otro, socio, empuje), { error: 'no_existe' });
  await cargar(DIAS()); // le cargan otra: la anterior ya no la usa
  assert.deepEqual(await empezar(empuje), { error: 'no_existe' });
  assert.deepEqual(await sesiones(), []);
});

test('cada serie queda guardada en el momento, con lo que hizo de verdad', async () => {
  await empezar();
  assert.deepEqual(await hacer(press, 1, 10, 62.5), { ok: true });
  assert.deepEqual(await hacer(press, 2, 7, null), { ok: true });
  assert.deepEqual((await ver(press)).hechas, [{ reps: 10, peso: 62.5 }, { reps: 7, peso: null }]);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [2, 0], sigue: 1 }); // pasa al que falta
});

test('sigue con el último ejercicio que tocó, y después con el que quedó pendiente', async () => {
  await empezar();
  await hacer(remo, 1);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [0, 1], sigue: 1 });
  await hacer(remo, 2);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [0, 2], sigue: 0 });
  await hacer(press, 1);
  await hacer(press, 2);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [2, 2], sigue: null });
});

test('mandar dos veces la misma serie no la repite, y una que ya está no se pisa ni se saltea', async () => {
  await empezar();
  assert.deepEqual(await Promise.all([hacer(press, 1, 8, 60), hacer(press, 1, 8, 60)]), [{ ok: true }, { ok: true }]);
  assert.deepEqual(await hacer(press, 1, 9, 60), { error: 'otra_serie' });
  assert.deepEqual(await hacer(press, 1, 8, null), { error: 'otra_serie' });
  assert.deepEqual(await hacer(press, 3), { error: 'otra_serie' });
  assert.deepEqual((await ver(press)).hechas, [{ reps: 8, peso: 60 }]);
});

test('no guarda series si no está entrenando, ni de un ejercicio que no es de ese día', async () => {
  assert.deepEqual(await hacer(press, 1), { error: 'cerrado' });
  await empezar(tiron);
  for (const ejercicio of [press, NADIE, 'nada']) assert.deepEqual(await hacer(ejercicio, 1), { error: 'ejercicio' });
});

test('deshace solo la última serie', async () => {
  await empezar();
  await hacer(press, 1, 8);
  await hacer(press, 2, 9);
  assert.deepEqual(await deshacer(press, 1), { error: 'otra_serie' });
  assert.deepEqual(await deshacer(press, 2), { ok: true });
  assert.deepEqual(await deshacer(press, 2), { error: 'otra_serie' });
  assert.deepEqual((await ver(press)).hechas, [{ reps: 8, peso: 60 }]);
  await terminar();
  assert.deepEqual(await deshacer(press, 1), { error: 'otra_serie' }); // lo que ya cerró no se toca
});

test('un socio no ve ni toca el entrenamiento de otro', async () => {
  const nora = await otroSocio();
  await empezar();
  await hacer(press, 1);
  assert.equal(await ver(press, nora), null);
  assert.deepEqual(await hacer(press, 2, 8, 60, nora), { error: 'cerrado' });
  assert.deepEqual(await deshacerSerie(gimnasio, nora, press, 1), { error: 'otra_serie' });
  await terminarEntrenamiento(gimnasio, nora);
  await terminarEntrenamiento(otro, socio);
  assert.equal(await ejercicioEnCurso(otro, socio, press), null);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [1, 0], sigue: 0 });
});

test('al terminar, la hora es la de la última serie, y le toca el día que sigue', async () => {
  await empezar();
  await hacer(press, 1);
  await correrAtras(30);
  await terminar();
  const [{ fin }] = await sesiones();
  assert.ok(Math.abs(Date.now() - fin - 30 * 60_000) < 20_000, String(fin));
  const { toca, enCurso: abierto } = await verRutina();
  assert.deepEqual([toca, abierto], [1, null]);
  await terminar(); // otra vez no hace nada
  assert.equal((await sesiones()).length, 1);
});

test('si no hizo ninguna serie, no queda guardado ni cambia el día que le toca', async () => {
  await empezar();
  await terminar();
  assert.deepEqual(await sesiones(), []);
  assert.equal((await verRutina()).toca, 0);
});

test('si se lo olvida abierto, se cierra solo a las cuatro horas de la última serie', async () => {
  await empezar();
  await correrAtras(200);
  await hacer(press, 1);
  await correrAtras(230); // empezó hace más de siete horas, pero la última serie es de hace menos de cuatro
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [1, 0], sigue: 0 });
  await correrAtras(15);
  const despues = await verRutina();
  assert.deepEqual([despues.enCurso, despues.toca], [null, 1]);
  assert.ok((await sesiones())[0].fin);
  assert.deepEqual(await hacer(press, 2), { error: 'cerrado' });

  await empezar(); // y si no hizo nada, desaparece
  await correrAtras(245);
  assert.equal(await ver(press), null);
  assert.equal((await sesiones()).length, 1);
});

test('si le corrigen la rutina mientras entrena, sigue con lo nuevo y no pierde lo hecho', async () => {
  await empezar();
  await hacer(press, 1);
  const [, dos] = DIAS();
  await corregirRutina(gimnasio, instructor, socio, rutina, [{ nombre: 'Empuje', ejercicios: [plan(remo), plan(press, { series: 4, peso: 70 })] }, dos]);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [0, 1], sigue: 1 });
  const { series, hechas } = await ver(press);
  assert.deepEqual([series.length, series[0].peso, hechas], [4, 70, [{ reps: 8, peso: 60 }]]);
});

test('si le cargan otra rutina mientras entrena, lo que hizo queda y empieza con la nueva', async () => {
  await empezar();
  await hacer(press, 1);
  await cargar(DIAS());
  const { dias, enCurso: abierto } = await verRutina();
  assert.equal(abierto, null);
  assert.ok((await empezar(dias[0].id)).id);
  assert.deepEqual((await sesiones()).map(({ dia, fin }) => [dia, fin !== null]), [[empuje, true], [dias[0].id, false]]);
});

test('muestra lo de la última vez, la haya hecho en el día que sea, y la mejor carga sin contar hoy', async () => {
  const nora = await otroSocio();
  await cargarRutina(gimnasio, instructor, nora, DIAS());
  await empezar((await verRutina(nora)).dias[0].id, nora);
  await hacer(remo, 1, 8, 200, nora); // lo de otro socio no cuenta
  await terminarEntrenamiento(gimnasio, nora);

  await empezar(empuje);
  await hacer(remo, 1, 6, 70);
  await hacer(remo, 2, 8, 70);
  await correrAtras(60);
  await terminar();
  await empezar(tiron);
  await hacer(remo, 1, 12, 50);
  await hacer(remo, 2, 10, null);
  await correrAtras(30);
  await terminar();

  await empezar(empuje);
  await hacer(remo, 1, 5, 80);
  const { ultima, mejor, hechas } = await ver(remo);
  assert.deepEqual(ultima, [{ reps: 12, peso: 50 }, { reps: 10, peso: null }]);
  assert.deepEqual(mejor, { reps: 8, peso: 70 });
  assert.deepEqual(hechas, [{ reps: 5, peso: 80 }]);
});

test('después de cada serie corre el descanso que puso el instructor, y sigue aunque pase a otro ejercicio', async () => {
  await empezar();
  assert.equal(await descansando(), null);
  await hacer(press, 1);
  assert.deepEqual(await descansando(), { ejercicio: press, numero: 1, dura: 90, lleva: 0 });
  await correrAtras(1);
  assert.deepEqual(await descansando(), { ejercicio: press, numero: 1, dura: 90, lleva: 60 });
  assert.deepEqual(await descansando(remo), { ejercicio: press, numero: 1, dura: 90, lleva: 60 });
  await hacer(press, 2); // arranca de nuevo, aunque no haya avisado que ya estaba
  assert.deepEqual(await descansando(), { ejercicio: press, numero: 2, dura: 90, lleva: 0 });
});

test('si avisa que ya está, el descanso termina y queda cuánto fue', async () => {
  await empezar();
  await hacer(press, 1);
  await correrAtras(1);
  await terminarDescanso(gimnasio, await otroSocio(), press, 1); // el de otro no lo toca
  await terminarDescanso(gimnasio, socio, press, 2); // ni el de una serie que no hizo
  await terminarDescanso(gimnasio, socio, 'nada', 1);
  assert.equal((await descansando()).lleva, 60);
  await terminarDescanso(gimnasio, socio, press, 1);
  assert.equal(await descansando(), null);
  await correrAtras(1);
  await terminarDescanso(gimnasio, socio, press, 1); // avisar de nuevo no lo cambia
  const { rows } = await db.query('select h.descanso_seg from series h join sesiones s on s.id = h.sesion_id where s.socio_id = $1', [socio]);
  assert.deepEqual(rows.map(({ descanso_seg }) => redondear(descanso_seg)), [60]);
});

test('al deshacer una serie vuelve al descanso que tenía', async () => {
  await empezar();
  await hacer(press, 1);
  await correrAtras(1);
  await hacer(press, 2); // la marcó sin querer
  await deshacer(press, 2);
  assert.deepEqual(await descansando(), { ejercicio: press, numero: 1, dura: 90, lleva: 60 });
  await deshacer(press, 1);
  assert.equal(await descansando(), null);
});

test('no cuenta el descanso si el instructor no lo puso, ni si se pasó más de diez minutos', async () => {
  const [, dos] = DIAS();
  await cargar([{ nombre: 'Empuje', ejercicios: [plan(press, { descanso: null }), plan(remo)] }, dos]);
  await empezar((await verRutina()).dias[0].id);
  await hacer(press, 1);
  assert.equal(await descansando(), null);
  await hacer(remo, 1);
  await correrAtras(11);
  assert.equal((await descansando()).lleva, 660); // un minuto y medio de descanso, y nueve y medio de más
  await correrAtras(1);
  assert.equal(await descansando(), null);
});

test('"Lo hago después" pasa al que sigue, y al terminarlo vuelve a ofrecer el que quedó', async () => {
  await empezar();
  await hacer(press, 1);
  assert.equal((await ver(press)).otro, remo);
  assert.deepEqual(await pasar(remo), { ok: true });
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [1, 0], sigue: 1 }); // lo que hizo se conserva
  assert.equal((await ver(remo)).otro, press); // del último da la vuelta
  await hacer(remo, 1);
  await hacer(remo, 2);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [1, 2], sigue: 0 });
  assert.equal((await ver(press)).otro, null); // ya no hay otro para hacer antes
  await hacer(press, 2);
  assert.deepEqual(await enCurso(), { dia: 0, hechas: [2, 2], sigue: null });
});

test('ofrece primero los de más abajo, y saltea los que ya terminó', async () => {
  const [tres, cuatro] = [await nuevoEjercicio(), await nuevoEjercicio()];
  await cargar([{ nombre: 'Largo', ejercicios: [press, remo, tres, cuatro].map((ejercicio) => plan(ejercicio, { series: 1 })) }]);
  await empezar((await verRutina()).dias[0].id);
  const ofrece = async (ejercicio) => (await ver(ejercicio)).otro;
  assert.deepEqual([await ofrece(press), await ofrece(remo), await ofrece(cuatro)], [remo, tres, press]);
  await hacer(tres, 1);
  assert.deepEqual([await ofrece(remo), await ofrece(cuatro)], [cuatro, press]);
  await hacer(press, 1);
  assert.equal(await ofrece(cuatro), remo);
});

test('no pasa a un ejercicio de otro día, ni si no está entrenando', async () => {
  assert.deepEqual(await pasar(press), { error: 'cerrado' });
  await empezar(tiron);
  for (const ejercicio of [press, NADIE, 'nada']) assert.deepEqual(await pasar(ejercicio), { error: 'ejercicio' }, ejercicio);
  assert.deepEqual(await pasar(remo, await otroSocio()), { error: 'cerrado' });
});

test('la cuenta se lee en minutos y segundos, y con un más si se pasó', () => {
  assert.deepEqual([90, 60, 9, 0, -1, -75, 900].map(describirDescanso), ['1:30', '1:00', '0:09', '0:00', '+0:01', '+1:15', '15:00']);
});

test('de qué serie habla un pedido: lo que no es un número de serie queda en cero', () => {
  assert.deepEqual(leerCual({ ejercicio: press, numero: 2 }), { ejercicio: press, numero: 2 });
  for (const numero of [0, -1, 1.5, 21, 'uno', null, undefined, {}]) assert.deepEqual(leerCual({ numero }), { ejercicio: '', numero: 0 }, String(numero));
});

test('en un día no se puede repetir un ejercicio', () => {
  const { errores } = leerRutina([{ nombre: 'Empuje', ejercicios: [plan(press), plan(press)] }]);
  assert.deepEqual(errores, { '0.ejercicios': 'Hay un ejercicio repetido.' });
});

test('propone lo que puso el instructor, y si cambió el peso, sigue con ese', () => {
  const iguales = Array(3).fill({ min: 8, max: 10, peso: 60 });
  assert.deepEqual(proponerSerie(iguales, [], [{ reps: 10, peso: 50 }]), { reps: 8, peso: 60 });
  assert.deepEqual(proponerSerie(iguales, [{ reps: 10, peso: 55 }], []), { reps: 8, peso: 55 });
  assert.deepEqual(proponerSerie(iguales, [{ reps: 10, peso: null }], []), { reps: 8, peso: null });
});

test('en una pirámide, cada serie propone la suya', () => {
  const piramide = [{ min: 12, max: 12, peso: 110 }, { min: 10, max: 10, peso: 120 }, { min: 8, max: 8, peso: null }];
  assert.deepEqual(proponerSerie(piramide, [], []), { reps: 12, peso: 110 });
  assert.deepEqual(proponerSerie(piramide, [{ reps: 12, peso: 100 }], []), { reps: 10, peso: 120 });
  const dos = [{ reps: 12, peso: 110 }, { reps: 10, peso: 120 }];
  assert.deepEqual(proponerSerie(piramide, dos, []), { reps: 8, peso: 120 }); // sin peso en el plan, el de la anterior
  assert.deepEqual(proponerSerie(piramide, dos, [...dos, { reps: 8, peso: 130 }]), { reps: 8, peso: 130 }); // o el de la última vez
  assert.deepEqual(proponerSerie([...piramide.slice(0, 2), piramide[1]], [dos[0], { reps: 10, peso: 115 }], []), { reps: 10, peso: 115 }); // igual que la anterior: sigue con el que usó
});

test('si el instructor no puso peso, propone el de la última vez', () => {
  const plan = Array(3).fill({ min: 8, max: 10, peso: null });
  assert.deepEqual(proponerSerie(plan, [], []), { reps: 8, peso: null });
  assert.deepEqual(proponerSerie(plan, [], [{ reps: 8, peso: 40 }]), { reps: 8, peso: 40 });
  assert.deepEqual(proponerSerie(plan, [{ reps: 8, peso: 45 }], [{ reps: 8, peso: 40 }, { reps: 8, peso: 40 }]), { reps: 8, peso: 45 });
});

test('lee lo que se escribe, con coma o con punto, y cero kilos es sin peso', () => {
  assert.deepEqual(leerSerie({ reps: '8', peso: '42,5' }), { serie: { reps: 8, peso: 42.5 } });
  assert.deepEqual(leerSerie({ reps: 8, peso: 42.5 }), { serie: { reps: 8, peso: 42.5 } });
  for (const peso of ['0', '', 0, null, undefined, '0,001']) assert.deepEqual(leerSerie({ reps: 8, peso }), { serie: { reps: 8, peso: null } }, String(peso));
  for (const reps of ['', '0', '101', '8,5', 'ocho', -1, null, {}]) assert.deepEqual(Object.keys(leerSerie({ reps, peso: 1 }).errores), ['reps'], String(reps));
  for (const peso of ['1000', 'mucho', -5, NaN]) assert.deepEqual(Object.keys(leerSerie({ reps: 8, peso }).errores), ['peso'], String(peso));
});

test('lo que hizo se lee corto, y junta las series que siguen con el mismo peso', () => {
  const hechas = (...series) => series.map(([peso, reps]) => ({ peso, reps }));
  const describir = (...series) => describirHechas(hechas(...series)).replaceAll('\u00a0', '_'); // los espacios que no cortan el renglón
  assert.equal(describir([60, 10], [60, 9], [60, 8]), '60_kg_×_10, 9, 8');
  assert.equal(describir([60, 10], [60, 9], [57.5, 8], [null, 12]), '60_kg_×_10, 9 · 57,5_kg_×_8 · sin_peso_×_12');
  assert.equal(describirHechas(hechas([null, 12], [null, 10])), '12, 10 repeticiones');
  assert.equal(describirHechas(hechas([null, 1])), '1 repetición');
  assert.equal(describirRepeticiones({ min: 8, max: 10 }), 'De 8 a 10 repeticiones');
  assert.equal(describirRepeticiones({ min: 12, max: 12 }), '12 repeticiones');
  assert.equal(describirRepeticiones({ min: 1, max: 1 }), '1 repetición');
});
