// Prueba la sala del instructor contra la base local: quién aparece, en qué ejercicio y en qué está. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, dia, gimnasio, otro, socio } from './ayuda.mjs';

const { describirDescanso } = await import('@/comun/entrenamiento');
const { describirAlerta, enQueEsta, teNecesita } = await import('@/comun/sala');
const { describirCorrecciones } = await import('@/comun/texto');
const { cargarRutina, corregirRutina } = await import('@/servidor/armar-rutina');
const { deshacerSerie, ejercicioEnCurso, empezarEntrenamiento, guardarSerie, pasarAEjercicio, terminarDescanso, terminarEntrenamiento } = await import('@/servidor/entrenamiento');
const { resumenDelEntrenamiento } = await import('@/servidor/resumen');
const { rutinaDelSocio } = await import('@/servidor/rutina');
const { corregirSerie, quienesEntrenan, rutinasPorArmar, yaHablaron } = await import('@/servidor/sala');

let numero = 0;
const nuevoEjercicio = (nombre) => agregar('ejercicios', { gimnasio_id: gimnasio.id, nombre: `${nombre} ${numero}`, musculo_principal: 'pecho', musculos_secundarios: [] });

let instructor;
let press;
let remo;
beforeEach(async () => {
  // Cada prueba empieza con la sala vacía, y sin que nadie haya venido antes.
  for (const tabla of ['sesiones', 'ingresos']) await db.query(`delete from ${tabla} where gimnasio_id = any($1)`, [[gimnasio.id, otro.id]]);
  numero += 1;
  [press, remo] = [await nuevoEjercicio('Press'), await nuevoEjercicio('Remo')];
  instructor = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'instructor', nombre: 'Diego', apellido: 'Prueba', email: `sala${numero}@example.com` });
  await cargar(socio);
});

const plan = (ejercicio, datos) => ({ ejercicio, series: 2, repsMin: 8, repsMax: 10, peso: 60, distintas: null, descanso: 90, nota: null, ...datos });
const cargar = (cual, datos) =>
  cargarRutina(gimnasio, instructor, cual, [{ nombre: 'Empuje', ejercicios: [plan(press, datos), plan(remo, datos)] }, { nombre: 'Tirón', ejercicios: [plan(remo, datos)] }]);
const empezar = async (cual = socio) => {
  const { id } = await empezarEntrenamiento(gimnasio, cual, (await rutinaDelSocio(gimnasio, cual)).dias[0].id);
  assert.ok(id);
  return id;
};
const hacer = (ejercicio, numero, cual = socio) => guardarSerie(gimnasio, cual, { ejercicio, numero, serie: { reps: 8, peso: 60 } });
/** Corre todo lo del entrenamiento hacia atrás, como si hubieran pasado esos segundos. */
const pasaron = async (segundos, cual = socio) => {
  await db.query('update sesiones set inicio = inicio - make_interval(secs => $2) where socio_id = $1 and fin is null', [cual, segundos]);
  await db.query('update series set registrada_en = registrada_en - make_interval(secs => $2) where sesion_id in (select id from sesiones where socio_id = $1 and fin is null)', [cual, segundos]);
};
/** Lo que se lee en la sala: "Ana, Press 1/2, En serie". El reloj se redondea a diez segundos, por lo que tarda la prueba. */
const leer = async () => {
  const { ahora, gente } = await quienesEntrenan(gimnasio);
  const redondear = (_, minutos, segundos) => describirDescanso(Math.round((minutos * 60 + Number(segundos)) / 10) * 10);
  return gente.map((p) => {
    const { palabra, tiempo = '' } = enQueEsta(p, ahora);
    return `${p.nombre}, ${p.ejercicio.nombre.replace(` ${numero}`, '')} ${p.hechas}/${p.series}, ${`${palabra} ${tiempo.replace(/(\d+):(\d\d)/, redondear)}`.trim()}`;
  });
};

test('sigue a alguien desde que empieza hasta que termina', async () => {
  assert.deepEqual(await leer(), []);
  await empezar();
  assert.deepEqual(await leer(), ['Ana, Press 0/2, En serie']);
  await hacer(press, 1);
  await pasaron(30);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, Descansa 1:00']);
  await terminarDescanso(gimnasio, socio, press, 1);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, En serie']);
  await hacer(press, 2);
  assert.match((await leer())[0], /^Ana, Press 2\/2, Descansa 1:/); // terminó ese: se queda ahí hasta que avisa o marca otra cosa
  await pasaron(120);
  assert.deepEqual(await leer(), ['Ana, Press 2/2, Se pasó 0:30']);
  await terminarDescanso(gimnasio, socio, press, 2);
  assert.deepEqual(await leer(), ['Ana, Remo 0/2, En serie']);
  await hacer(remo, 1);
  await hacer(remo, 2);
  assert.deepEqual(await leer(), ['Ana, Remo 2/2, Hizo todo']); // aunque esté descansando: ya no le queda nada
  await terminarEntrenamiento(gimnasio, socio);
  assert.deepEqual(await leer(), []);
});

test('con "Lo hago después" pasa al otro ejercicio, y al terminarlo vuelve al que dejó', async () => {
  await empezar();
  await hacer(press, 1);
  await pasarAEjercicio(gimnasio, socio, remo);
  assert.match((await leer())[0], /^Ana, Remo 0\/2, Descansa/); // el descanso sigue corriendo
  await hacer(remo, 1);
  await hacer(remo, 2);
  await terminarDescanso(gimnasio, socio, remo, 2);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, En serie']);
  await deshacerSerie(gimnasio, socio, remo, 2);
  assert.deepEqual((await leer())[0].slice(0, 13), 'Ana, Remo 1/2');
});

test('sin descanso cargado no inventa uno', async () => {
  await cargar(socio, { descanso: null });
  await empezar();
  await hacer(press, 1);
  await pasaron(120);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, En serie']);
  await hacer(press, 2);
  assert.deepEqual(await leer(), ['Ana, Remo 0/2, En serie']);
});

test('a los diez minutos sin novedades dice hace cuánto fue lo último, y no supone más', async () => {
  await empezar();
  await pasaron(590);
  assert.deepEqual(await leer(), ['Ana, Press 0/2, En serie']);
  await pasaron(130);
  assert.deepEqual(await leer(), ['Ana, Press 0/2, Empezó hace 12 min']);
  await hacer(press, 1);
  await pasaron(90 + 590);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, Se pasó 9:50']);
  await pasaron(60);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, Última serie hace 12 min']);
  await terminarDescanso(gimnasio, socio, press, 1); // vuelve después de un rato y toca "Ya estoy"
  assert.deepEqual(await leer(), ['Ana, Press 1/2, En serie']);
});

test('van por orden de llegada, y no cambian de lugar', async () => {
  const beto = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Beto', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  await cargar(beto);
  await empezar(beto);
  await empezar();
  const nombres = async () => (await quienesEntrenan(gimnasio)).gente.map(({ nombre }) => nombre);
  assert.deepEqual(await nombres(), ['Beto', 'Ana']);
  await hacer(press, 1);
  assert.deepEqual(await nombres(), ['Beto', 'Ana']);
  await hacer(press, 1, beto);
  assert.deepEqual(await nombres(), ['Beto', 'Ana']);
});

test('no muestra a los de otro gimnasio, ni a quien se olvidó de terminar, y mirar no cierra nada', async () => {
  const id = await empezar();
  assert.deepEqual((await quienesEntrenan(otro)).gente, []);
  await hacer(press, 1);
  await pasaron(3.9 * 3600);
  assert.equal((await leer()).length, 1);
  await pasaron(0.2 * 3600);
  assert.deepEqual(await leer(), []);
  assert.equal((await db.query('select 1 from sesiones where id = $1 and fin is null', [id])).rowCount, 1);
  assert.equal((await rutinaDelSocio(gimnasio, socio)).enCurso, null); // para el socio es la misma regla, y recién ahí se cierra
  assert.equal((await db.query('select 1 from sesiones where id = $1 and fin is null', [id])).rowCount, 0);
});

test('si le corrigen la rutina mientras entrena, sigue con lo nuevo; si le cargan otra, deja de estar', async () => {
  const { id } = await cargar(socio);
  await empezar();
  await hacer(press, 1);
  const corregida = [{ nombre: 'Empuje', ejercicios: [plan(remo, { series: 3 })] }, { nombre: 'Tirón', ejercicios: [plan(remo)] }];
  assert.ok(!('error' in (await corregirRutina(gimnasio, instructor, socio, id, corregida))));
  assert.match((await leer())[0], /^Ana, Remo 0\/3, /);
  await cargar(socio);
  assert.deepEqual(await leer(), []);
});

test('la ficha trae lo que le puso el instructor, lo que hizo hoy y lo de la última vez, del ejercicio en el que está', async () => {
  const plan = { min: 8, max: 10, peso: 60 };
  const ficha = async () => (await quienesEntrenan(gimnasio, socio)).ficha;
  assert.equal(await ficha(), null); // todavía no empezó
  const sesion = await empezar();
  const sinTocar = { socio, sesion, series: [plan, plan], hechas: [], ultima: [], cambio: null, ajusto: null, enSuRutina: { carga: true, ejercicio: true } };
  assert.deepEqual(await ficha(), { ...sinTocar, ejercicio: press });
  await hacer(press, 1);
  assert.deepEqual(numeros((await ficha()).hechas), [{ reps: 8, peso: 60 }]);
  await pasarAEjercicio(gimnasio, socio, remo);
  assert.deepEqual(await ficha(), { ...sinTocar, ejercicio: remo });
  await terminarEntrenamiento(gimnasio, socio);
  assert.equal(await ficha(), null);

  await db.query("update sesiones set inicio = inicio - interval '7 days', fin = fin - interval '7 days' where socio_id = $1", [socio]);
  const { id } = await empezarEntrenamiento(gimnasio, socio, (await rutinaDelSocio(gimnasio, socio)).dias[0].id);
  assert.ok(id);
  const { hechas, ultima } = await ficha();
  assert.deepEqual([hechas, ultima], [[], [{ reps: 8, peso: 60 }]]); // lo de la semana pasada no cuenta como de hoy
});

test('la ficha es solo de quien está entrenando en ese gimnasio, y coincide con la lista', async () => {
  const beto = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Beto', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  await cargar(beto, { series: 3, descanso: null });
  await empezar();
  await empezar(beto);
  await hacer(press, 1, beto);
  const { gente, ficha } = await quienesEntrenan(gimnasio, beto);
  const enLaLista = gente.find(({ id }) => id === beto);
  assert.deepEqual([ficha.socio, ficha.ejercicio, ficha.series.length, ficha.hechas.length], [beto, enLaLista.ejercicio.id, enLaLista.series, enLaLista.hechas]);
  assert.equal((await quienesEntrenan(otro, beto)).ficha, null);
  assert.equal((await quienesEntrenan(gimnasio)).ficha, null);
  assert.equal((await quienesEntrenan(gimnasio, 'cualquier cosa')).ficha, null);
});

/** Como si hubiera entrenado hace esos días, a la misma hora. */
const entreno = async (dias, cual = socio) => {
  await db.query(
    `insert into sesiones (gimnasio_id, socio_id, inicio, fin) select $1, $2, d, d + interval '1 minute' from (select now() - make_interval(days => $3) as d) x`,
    [gimnasio.id, cual, dias],
  );
};
/** De las series que hizo, solo los números. */
const numeros = (hechas) => hechas.map(({ reps, peso }) => ({ reps, peso }));
const alerta = async (cual = socio) => (await quienesEntrenan(gimnasio)).gente.find(({ id }) => id === cual).alerta;

test('conviene acercarse si es su primer día, o si vuelve después de una semana o más', async () => {
  await empezar();
  assert.deepEqual(await alerta(), { dias: null, hablo: null });
  assert.equal(describirAlerta(await alerta()), 'Primer día');
  await entreno(20);
  assert.deepEqual(await alerta(), { dias: 20, hablo: null });
  assert.equal(describirAlerta(await alerta()), 'Vuelve después de 20 días');
  await entreno(7);
  assert.deepEqual(await alerta(), { dias: 7, hablo: null }); // cuenta desde la última
  await entreno(6);
  assert.equal(await alerta(), null);
  assert.equal(teNecesita((await quienesEntrenan(gimnasio)).gente[0]), false);
});

test('los días se cuentan con el reloj del gimnasio, no de a 24 horas', async () => {
  await empezar();
  await hacer(press, 1); // con una serie recién hecha sigue en la sala, aunque haya empezado hace horas
  // Entrenó hace siete fechas a las 23:59, y hoy empezó a las 0:01: pasaron seis días y dos minutos.
  const poner = (fecha, hora) => [gimnasio.zonaHoraria, `${fecha} ${hora}`];
  await db.query('update sesiones set inicio = $3::timestamp at time zone $2 where socio_id = $1 and fin is null', [socio, ...poner(dia(0), '00:01')]);
  await db.query(`insert into sesiones (gimnasio_id, socio_id, inicio, fin) select $1, $2, d, d from (select $4::timestamp at time zone $3 as d) x`, [gimnasio.id, socio, ...poner(dia(-7), '23:59')]);
  assert.deepEqual(await alerta(), { dias: 7, hablo: null });
});

test('si vino y no entrenó con la app también cuenta, pero el check-in de hoy no', async () => {
  const entro = (dias) => db.query('insert into ingresos (gimnasio_id, socio_id, entro_en) values ($1, $2, now() - make_interval(days => $3))', [gimnasio.id, socio, dias]);
  await empezar();
  await entro(0);
  assert.deepEqual(await alerta(), { dias: null, hablo: null });
  await entro(9);
  assert.deepEqual(await alerta(), { dias: 9, hablo: null });
  await entro(2);
  assert.equal(await alerta(), null);
});

test('"Ya hablamos" queda con el primero que lo dijo, y solo por ese entrenamiento', async () => {
  const otra = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'admin', nombre: 'Carla', apellido: 'Prueba', email: `sala${numero}b@example.com` });
  await yaHablaron(gimnasio, instructor, socio); // todavía no empezó: no pasa nada
  await entreno(20);
  await empezar();
  assert.deepEqual(await alerta(), { dias: 20, hablo: null });
  await yaHablaron(gimnasio, instructor, socio);
  await yaHablaron(gimnasio, otra, socio);
  assert.deepEqual(await alerta(), { dias: 20, hablo: 'Diego' }); // el motivo sigue, para la ficha
  assert.equal(teNecesita((await quienesEntrenan(gimnasio)).gente[0]), false);

  await hacer(press, 1);
  await terminarEntrenamiento(gimnasio, socio);
  await db.query("update sesiones set inicio = inicio - interval '10 days', fin = fin - interval '10 days' where socio_id = $1", [socio]);
  await empezar();
  assert.deepEqual(await alerta(), { dias: 10, hablo: null }); // volvió a faltar
});

test('"Ya hablamos" lo puede decir solo el equipo de ese gimnasio', async () => {
  await empezar();
  const deOtro = await agregar('staff', { gimnasio_id: otro.id, rol: 'instructor', nombre: 'Otro', apellido: 'Prueba', email: `sala${numero}c@example.com` });
  await yaHablaron(otro, deOtro, socio); // en su gimnasio, ese socio no existe
  await assert.rejects(yaHablaron(gimnasio, deOtro, socio), { code: '42501' });
  await assert.rejects(yaHablaron(gimnasio, socio, socio), { code: '42501' });
  await yaHablaron(gimnasio, instructor, 'cualquier cosa');
  assert.deepEqual(await alerta(), { dias: null, hablo: null });
});

const NADIE = '00000000-0000-0000-0000-000000000000';
/** Las que hizo hoy en el ejercicio en el que está, como las ve el instructor. */
const hoy = async () => (await quienesEntrenan(gimnasio, socio)).ficha.hechas;
const corregir = (id, reps, peso, quien = instructor, enCual = gimnasio) => corregirSerie(enCual, quien, id, { reps, peso });

test('al corregir una serie quedan los números nuevos y quién lo hizo, y el socio ve lo mismo', async () => {
  const otra = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'admin', nombre: 'Carla', apellido: 'Prueba', email: `sala${numero}d@example.com` });
  await empezar();
  await hacer(press, 1);
  await hacer(press, 2);
  const [primera, segunda] = await hoy();
  assert.deepEqual([primera.corrigio, segunda.corrigio], [null, null]);

  assert.deepEqual(await corregir(segunda.id, 6, 62.5), { ok: true });
  assert.deepEqual(await hoy(), [primera, { id: segunda.id, reps: 6, peso: 62.5, corrigio: 'Diego' }]);
  assert.deepEqual((await ejercicioEnCurso(gimnasio, socio, press)).hechas, await hoy());
  const { rows } = await db.query('select numero, corregida_por, corregida_en is not null as cuando from series where id = any($1) order by numero', [[primera.id, segunda.id]]);
  assert.deepEqual(rows, [{ numero: 1, corregida_por: null, cuando: false }, { numero: 2, corregida_por: instructor, cuando: true }]);

  assert.deepEqual(await corregir(segunda.id, 6, null, otra), { ok: true }); // era sin peso
  assert.deepEqual((await hoy())[1], { id: segunda.id, reps: 6, peso: null, corrigio: 'Carla' }); // queda la última
  assert.deepEqual(await corregir(segunda.id, 6, null), { ok: true });
  assert.equal((await hoy())[1].corrigio, 'Carla'); // con los mismos números no corrigió nada
  await terminarEntrenamiento(gimnasio, socio);
  assert.deepEqual((await ultimoResumen()).ejercicios[0].hechas, [{ reps: 8, peso: 60 }, { reps: 6, peso: null }]);
});

const ultimoResumen = async () => {
  const { rows } = await db.query('select id from sesiones where socio_id = $1 order by inicio desc limit 1', [socio]);
  return resumenDelEntrenamiento(gimnasio, socio, rows[0].id);
};

test('corregir una serie no mueve el descanso ni por dónde va', async () => {
  await empezar();
  await hacer(press, 1);
  await pasaron(30);
  await corregir((await hoy())[0].id, 5, 50);
  assert.deepEqual(await leer(), ['Ana, Press 1/2, Descansa 1:00']);
});

test('si el socio deshizo la serie ya no se corrige, y la que marcó en su lugar no se toca', async () => {
  await empezar();
  await hacer(press, 1);
  const [{ id }] = await hoy();
  await deshacerSerie(gimnasio, socio, press, 1);
  assert.deepEqual(await corregir(id, 5, 50), { error: 'no_existe' });
  await hacer(press, 1);
  assert.deepEqual(await corregir(id, 5, 50), { error: 'no_existe' });
  const [nueva] = await hoy();
  assert.deepEqual([numeros([nueva]), nueva.corrigio], [[{ reps: 8, peso: 60 }], null]);
  assert.notEqual(nueva.id, id);
});

test('si terminó de entrenar mientras la corregían, se guarda igual', async () => {
  await empezar();
  await hacer(press, 1);
  const [{ id }] = await hoy();
  await terminarEntrenamiento(gimnasio, socio);
  assert.deepEqual(await corregir(id, 5, 50), { ok: true });
  assert.deepEqual((await ultimoResumen()).ejercicios[0].hechas, [{ reps: 5, peso: 50 }]);
});

test('una serie la corrige solo el equipo de ese gimnasio', async () => {
  await empezar();
  await hacer(press, 1);
  const [serie] = await hoy();
  const deOtro = await agregar('staff', { gimnasio_id: otro.id, rol: 'instructor', nombre: 'Otro', apellido: 'Prueba', email: `sala${numero}e@example.com` });
  const recepcion = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'recepcion', nombre: 'Rita', apellido: 'Prueba', email: `sala${numero}f@example.com` });
  assert.deepEqual(await corregir(serie.id, 5, 50, deOtro, otro), { error: 'no_existe' }); // en su gimnasio, esa serie no existe
  for (const quien of [deOtro, recepcion, socio]) await assert.rejects(corregir(serie.id, 5, 50, quien), { code: '42501' });
  for (const id of [NADIE, 'cualquier cosa']) assert.deepEqual(await corregir(id, 5, 50), { error: 'no_existe' });
  assert.deepEqual(await hoy(), [serie]);
});

test('dice quién corrigió cada serie', () => {
  const de = (...quienes) => describirCorrecciones(quienes.map((corrigio) => ({ corrigio })));
  assert.equal(de(null, null), '');
  assert.equal(de(null, 'Diego'), 'Diego corrigió la serie 2');
  assert.equal(de('Diego', null, 'Diego'), 'Diego corrigió las series 1 y 3');
  assert.equal(de('Diego', 'Carla'), 'Diego corrigió la serie 1. Carla corrigió la serie 2');
});

test('las rutinas por armar: primero los últimos que se anotaron, hasta cinco, y cuántas son', async () => {
  const { total: antes } = await rutinasPorArmar(gimnasio);
  for (let i = 0; i < 6; i++) await agregar('socios', { gimnasio_id: gimnasio.id, nombre: `Nuevo ${i}`, apellido: 'Prueba', fecha_alta: dia(-i) });
  const { total, socios } = await rutinasPorArmar(gimnasio);
  assert.equal(total, antes + 6);
  assert.deepEqual(socios.map(({ nombre, hoy }) => [nombre, hoy]), [['Nuevo 0', true], ['Nuevo 1', false], ['Nuevo 2', false], ['Nuevo 3', false], ['Nuevo 4', false]]);
  assert.equal(socios[0].alta, dia(0));
  assert.ok(!socios.some(({ id }) => id === socio)); // esa ya tiene
  await cargar(socios[0].id);
  assert.equal((await rutinasPorArmar(gimnasio)).socios[0].nombre, 'Nuevo 1');
  assert.deepEqual(await rutinasPorArmar(otro), { total: 0, socios: [] });
});
