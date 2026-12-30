// Prueba cómo se arma y se carga la rutina de un socio, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, dia, gimnasio, otro, socio } from './ayuda.mjs';

const { MUSCULOS, nombrarDia, ZONAS } = await import('@/comun/musculos');
const { leerRutina, TOPES } = await import('@/comun/rutina');
const { describirPeso } = await import('@/comun/texto');
const { cargarRutina, corregirRutina, rutinaCargada } = await import('@/servidor/armar-rutina');
const { rutinaDelSocio } = await import('@/servidor/rutina');
const { sociosDelGimnasio } = await import('@/servidor/socios');
const { agregarEjercicios, DIAS_VACIOS, escribirDias, juntarSeries, moverEjercicio, nombreDelDia, sacarEjercicio, separarSeries, sinErrores } = await import(
  '@/app/(administracion)/socios/[id]/rutina/borrador'
);

let numero = 0;
const nuevoEjercicio = (donde = gimnasio, principal = 'pecho') =>
  agregar('ejercicios', { gimnasio_id: donde.id, nombre: `Ejercicio ${++numero}`, musculo_principal: principal, musculos_secundarios: ['triceps'] });

let instructor;
let press; // un ejercicio del gimnasio
beforeEach(async () => {
  press = await nuevoEjercicio();
  instructor = await agregar('staff', { gimnasio_id: gimnasio.id, rol: 'instructor', nombre: 'Diego', apellido: 'Prueba', email: `diego${numero}@example.com` });
});

const plan = (cambios = {}) => ({ ejercicio: press, series: 4, repsMin: 8, repsMax: 10, peso: 42.5, distintas: null, descanso: 90, nota: 'Despacio', ...cambios });
const PIRAMIDE = [{ repsMin: 12, repsMax: 12, peso: null }, { repsMin: 10, repsMax: 10, peso: 42.5 }, { repsMin: 6, repsMax: 8, peso: 50 }];
const enPiramide = { series: 3, repsMin: 6, repsMax: 12, peso: null, distintas: PIRAMIDE };
const cargar = (dias, cual = socio) => cargarRutina(gimnasio, instructor, cual, dias);
const unDia = (nombre, cambios) => [{ nombre, ejercicios: [plan(cambios)] }];
const cuantas = async () => {
  const { rows } = await db.query('select count(*)::int as total, count(*) filter (where activa)::int as activas from rutinas where socio_id = $1', [socio]);
  return rows[0];
};

test('la rutina que carga el instructor es la que ve el socio, en el mismo orden', async () => {
  const remo = await nuevoEjercicio(gimnasio, 'espalda');
  const { id } = await cargar([
    { nombre: 'Empuje', ejercicios: [plan(), plan({ ejercicio: remo, series: 3, repsMin: 12, repsMax: 12, peso: null, descanso: null, nota: null })] },
    { nombre: 'Tirón', ejercicios: [plan({ ejercicio: remo })] },
  ]);
  const { dias, toca } = await rutinaDelSocio(gimnasio, socio);
  assert.equal(toca, 0);
  assert.deepEqual(dias.map(({ nombre, ejercicios }) => [nombre, ejercicios.map(({ series, nota }) => [series.length, series[0], nota])]), [
    ['Empuje', [[4, { min: 8, max: 10 }, 'Despacio'], [3, { min: 12, max: 12 }, null]]],
    ['Tirón', [[4, { min: 8, max: 10 }, 'Despacio']]],
  ]);
  const { rows } = await db.query('select dias_por_semana, desde::text, hasta, creada_por from rutinas where id = $1', [id]);
  assert.deepEqual(rows[0], { dias_por_semana: 2, desde: dia(0), hasta: null, creada_por: instructor }); // el hoy del gimnasio
});

test('el equipo la ve con los pesos y los descansos, también si las series son distintas', async () => {
  assert.equal(await rutinaCargada(gimnasio, socio), null);
  await cargar(unDia('Empuje'));
  const { desde, dias } = await rutinaCargada(gimnasio, socio);
  assert.equal(desde, dia(0));
  const [{ principal, secundarios, descanso, nota, series }] = dias[0].ejercicios;
  assert.deepEqual({ principal, secundarios, descanso, nota }, { principal: 'pecho', secundarios: ['triceps'], descanso: 90, nota: 'Despacio' });
  assert.deepEqual(series, Array(4).fill({ min: 8, max: 10, peso: 42.5 }));

  await cargar(unDia('Empuje', enPiramide));
  const [enPantalla] = (await rutinaCargada(gimnasio, socio)).dias[0].ejercicios;
  assert.deepEqual(enPantalla.series, [{ min: 12, max: 12, peso: null }, { min: 10, max: 10, peso: 42.5 }, { min: 6, max: 8, peso: 50 }]);
  const [delSocio] = (await rutinaDelSocio(gimnasio, socio)).dias[0].ejercicios;
  assert.deepEqual(delSocio.series, [{ min: 12, max: 12 }, { min: 10, max: 10 }, { min: 6, max: 8 }]);
});

const corregir = (id, dias, cual = socio) => corregirRutina(gimnasio, instructor, cual, id, dias);
const entrenar = (diaId, haceDias) =>
  db.query(
    `insert into sesiones (gimnasio_id, socio_id, rutina_dia_id, inicio, fin)
     values ($1, $2, $3, now() - make_interval(days => $4), now() - make_interval(days => $4))`,
    [gimnasio.id, socio, diaId, haceDias],
  );
const diasDe = async (rutina) =>
  (await db.query('select id, orden, nombre from rutina_dias where rutina_id = $1 order by orden, nombre', [rutina])).rows;
const nombres = ({ dias }) => dias.map(({ nombre }) => nombre);

test('al corregirla sigue siendo la misma, y al socio le toca el día que le tocaba', async () => {
  const remo = await nuevoEjercicio(gimnasio, 'espalda');
  const { id } = await cargar([...unDia('Uno'), ...unDia('Dos'), ...unDia('Tres')]);
  const antes = await diasDe(id);
  await entrenar(antes[0].id, 0);
  assert.equal((await rutinaDelSocio(gimnasio, socio)).toca, 1);

  const corregida = [{ nombre: 'Primero', ejercicios: [plan({ ejercicio: remo, ...enPiramide }), plan({ peso: 60 })] }, ...unDia('Dos'), ...unDia('Tres')];
  assert.deepEqual(await corregir(id, corregida), { id });
  assert.deepEqual(await diasDe(id), [{ ...antes[0], nombre: 'Primero' }, antes[1], antes[2]]);
  assert.deepEqual(await cuantas(), { total: 1, activas: 1 });
  const { dias, toca } = await rutinaDelSocio(gimnasio, socio);
  assert.equal(toca, 1);
  assert.ok(dias[0].hecho !== null);
  const [primero] = (await rutinaCargada(gimnasio, socio)).dias;
  assert.deepEqual(primero.ejercicios.map(({ id, series }) => [id, series.length, series.at(-1).peso]), [[remo, 3, 50], [press, 4, 60]]);
});

test('si se saca un día que ya hizo, no se ve más, y la sesión queda', async () => {
  const { id } = await cargar([...unDia('Uno'), ...unDia('Dos'), ...unDia('Tres')]);
  const [uno, dos, tres] = await diasDe(id);
  await entrenar(uno.id, 5);
  await entrenar(dos.id, 3);
  await entrenar(tres.id, 1);
  await corregir(id, [...unDia('Uno'), ...unDia('Dos')]);
  const { dias, toca } = await rutinaDelSocio(gimnasio, socio);
  assert.deepEqual([dias.length, toca], [2, 0]); // terminó la vuelta: empieza por el primero
  const { rows } = await db.query(
    'select r.dias_por_semana, (select count(*)::int from sesiones where rutina_dia_id = $2) as sesiones from rutinas r where r.id = $1',
    [id, tres.id],
  );
  assert.deepEqual(rows, [{ dias_por_semana: 2, sesiones: 1 }]);

  await corregir(id, [...unDia('Uno'), ...unDia('Dos'), ...unDia('Otro tercero')]);
  assert.deepEqual(nombres(await rutinaCargada(gimnasio, socio)), ['Uno', 'Dos', 'Otro tercero']);
  assert.deepEqual(nombres(await rutinaDelSocio(gimnasio, socio)), ['Uno', 'Dos', 'Otro tercero']);
});

test('no corrige una que el socio ya no usa, ni la de otro, ni con un ejercicio que no puede usar', async () => {
  const { id: vieja } = await cargar(unDia('Vieja'));
  const { id: nueva } = await cargar(unDia('Nueva'));
  const nora = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Nora', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  for (const [rutina, cual] of [[vieja], [nueva, nora], [nueva, 'nada'], ['nada'], ['00000000-0000-0000-0000-000000000000']]) {
    assert.deepEqual(await corregir(rutina, unDia('Cambiada'), cual), { error: 'otra_rutina' }, `${rutina} ${cual}`);
  }
  for (const ejercicio of [await nuevoEjercicio(otro), '00000000-0000-0000-0000-000000000000', 'nada']) {
    assert.deepEqual(await corregir(nueva, unDia('Cambiada', { ejercicio })), { error: 'ejercicio' });
  }
  assert.deepEqual([...(await diasDe(vieja)), ...(await diasDe(nueva))].map(({ nombre }) => nombre), ['Vieja', 'Nueva']);
  assert.equal((await rutinaCargada(gimnasio, socio)).dias[0].ejercicios.length, 1);
});

test('al cargar otra, la anterior queda guardada y sin usar', async () => {
  await cargar(unDia('Vieja'));
  await cargar(unDia('Nueva'));
  assert.deepEqual(await cuantas(), { total: 2, activas: 1 });
  assert.equal((await rutinaDelSocio(gimnasio, socio)).dias[0].nombre, 'Nueva');
});

test('si se cargan dos a la vez, quedan las dos guardadas y una sola en uso', async () => {
  const resultados = await Promise.all(['Una', 'Otra'].map((nombre) => cargar(unDia(nombre))));
  assert.ok(resultados.every(({ id }) => id), JSON.stringify(resultados));
  assert.deepEqual(await cuantas(), { total: 2, activas: 1 });
});

test('con un ejercicio que no puede usar no guarda nada, y el socio sigue con la que tenía', async () => {
  await cargar(unDia('Vieja'));
  for (const ejercicio of [await nuevoEjercicio(otro), '00000000-0000-0000-0000-000000000000', 'nada']) {
    assert.deepEqual(await cargar([...unDia('Nueva'), ...unDia('Mala', { ejercicio })]), { error: 'ejercicio' }, ejercicio);
  }
  assert.deepEqual(await cuantas(), { total: 1, activas: 1 });
  assert.equal((await rutinaDelSocio(gimnasio, socio)).dias[0].nombre, 'Vieja');
});

test('no le carga una rutina a un socio de otro gimnasio, ni a uno que no existe', async () => {
  const ajeno = await agregar('socios', { gimnasio_id: otro.id, nombre: 'Ajeno', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  for (const id of [ajeno, '00000000-0000-0000-0000-000000000000', 'nada']) {
    assert.deepEqual(await cargar(unDia('Empuje'), id), { error: 'no_existe' }, id);
  }
  assert.equal(await rutinaCargada(otro, ajeno), null);
});

test('la lista de socios dice quién tiene rutina', async () => {
  const conRutina = async () => (await sociosDelGimnasio(gimnasio)).find(({ id }) => id === socio).conRutina;
  assert.equal(await conRutina(), false);
  await cargar(unDia('Empuje'));
  assert.equal(await conRutina(), true);
});

const escrito = (cambios = {}) => ({ ejercicio: 'a', series: '4', repsMin: '8', repsMax: '10', peso: '42,5', descanso: '90', nota: '', ...cambios });
const leer = (cambios) => leerRutina([{ nombre: 'Piernas', ejercicios: [escrito(cambios)] }]);

test('lee lo que se escribe en el formulario: con coma o con punto, y lo opcional vacío', () => {
  assert.deepEqual(leerRutina([{ nombre: '  Tren   inferior ', ejercicios: [escrito({ nota: ' Con  calma ' })] }]), {
    dias: [{ nombre: 'Tren inferior', ejercicios: [{ ejercicio: 'a', series: 4, repsMin: 8, repsMax: 10, peso: 42.5, distintas: null, descanso: 90, nota: 'Con calma' }] }],
  });
  const { dias } = leer({ repsMin: ' 12 ', repsMax: '', peso: ' ', descanso: '', nota: null });
  assert.deepEqual(dias[0].ejercicios[0], { ejercicio: 'a', series: 4, repsMin: 12, repsMax: 12, peso: null, distintas: null, descanso: null, nota: null });
  assert.equal(leer({ peso: '42.5' }).dias[0].ejercicios[0].peso, 42.5);
  assert.deepEqual(leerRutina(leer().dias), leer()); // lo que ya leyó la pantalla, leído de nuevo por la API
});

const serie = (repsMin, repsMax = '', peso = '') => ({ repsMin, repsMax, peso });

test('lee las series una por una, y si quedaron iguales es como haberlas escrito juntas', () => {
  const distintas = [serie('12'), serie('10', '10', '42,5'), serie('6', '8', '50')];
  const leida = leer({ series: 'x', repsMin: '', distintas }); // lo de afuera no cuenta
  assert.deepEqual(leida.dias[0].ejercicios[0], { ejercicio: 'a', ...enPiramide, descanso: 90, nota: null });
  assert.deepEqual(leerRutina(leida.dias), leida);
  const { series, repsMin, repsMax, peso, distintas: detalle } = leer({ distintas: [serie('10', '', '20'), serie('10', '10', '20,0')] }).dias[0].ejercicios[0];
  assert.deepEqual([series, repsMin, repsMax, peso, detalle], [2, 10, 10, 20, null]);
});

test('en las series una por una, dice en cuál está el error', () => {
  assert.deepEqual(Object.keys(leer({ distintas: [serie('12'), serie('', '', 'x'), serie('8', '6')] }).errores), ['0.0.1.repsMin', '0.0.1.peso', '0.0.2.repsMax']);
  for (const mal of [[], 'x', 7, {}, Array(21).fill(serie('8'))]) assert.deepEqual(Object.keys(leer({ distintas: mal }).errores), ['0.0.series']);
});

test('dice qué corregir y dónde', () => {
  for (const [campo, ...malos] of [
    ['series', '', '0', '21', '2,5', '-3', 'tres', null, {}],
    ['repsMin', '', '0', '101', '8 a 10'],
    ['repsMax', '7', '101', 'x'],
    ['peso', '0', '0,001', '1000', '-5', '60 kg', Infinity, NaN],
    ['descanso', '0', '901', '1,5', 'un minuto'],
    ['nota', 'x'.repeat(TOPES.nota + 1)],
  ]) {
    for (const mal of malos) assert.deepEqual(Object.keys(leer({ [campo]: mal }).errores ?? {}), [`0.0.${campo}`], `${campo}: ${String(mal)}`);
  }
  assert.deepEqual(Object.keys(leerRutina([{ nombre: ' ', ejercicios: [] }, { nombre: 'x'.repeat(41), ejercicios: [escrito()] }]).errores), [
    '0.nombre', '0.ejercicios', '1.nombre',
  ]);
  assert.deepEqual(Object.keys(leerRutina([{ nombre: 'A', ejercicios: Array(21).fill(escrito()) }]).errores), ['0.ejercicios']);
});

test('lo que llega a la API puede ser cualquier cosa', () => {
  for (const dias of [undefined, null, 'x', 7, {}, [], Array(8).fill({ nombre: 'A', ejercicios: [escrito()] })]) {
    assert.ok(leerRutina(dias).errores.dias, JSON.stringify(dias));
  }
  for (const dia of [null, 'x', [], { nombre: 7, ejercicios: 'x' }, { nombre: 'A', ejercicios: [null] }, { nombre: 'A', ejercicios: ['x', 3] }]) {
    assert.ok(leerRutina([dia]).errores, JSON.stringify(dia));
  }
});

test('mientras se arma: el ejercicio nuevo copia los números del anterior, y se puede cambiar el orden', () => {
  let dias = agregarEjercicios(DIAS_VACIOS, 0, ['a']);
  assert.deepEqual(dias[0].ejercicios, [{ ejercicio: 'a', series: '', repsMin: '', repsMax: '', descanso: '', peso: '', distintas: null, nota: null }]);
  dias[0].ejercicios[0] = escrito({ nota: 'Con calma' });
  dias = agregarEjercicios(dias, 1, ['b', 'c']);
  const { peso, nota, ...copiado } = dias[1].ejercicios[1];
  assert.deepEqual([peso, nota], ['', null]); // el peso y la nota son de cada ejercicio
  assert.deepEqual(copiado, { ejercicio: 'c', series: '4', repsMin: '8', repsMax: '10', descanso: '90', distintas: null });

  const orden = (d) => d[1].ejercicios.map(({ ejercicio }) => ejercicio);
  assert.deepEqual(orden(moverEjercicio(dias, 1, 0, 1)), ['c', 'b']);
  assert.deepEqual(orden(moverEjercicio(dias, 1, 1, -1)), ['c', 'b']);
  assert.deepEqual(orden(sacarEjercicio(dias, 1, 0)), ['c']);
  assert.deepEqual(orden(dias), ['b', 'c']); // no toca lo que había
});

test('las series se separan con lo que ya estaba escrito, y al juntarlas quedan como la primera', () => {
  const separadas = separarSeries(escrito());
  assert.deepEqual(separadas, Array(4).fill(serie('8', '10', '42,5')));
  for (const series of ['', '1', '21', '2,5', 'x']) assert.equal(separarSeries(escrito({ series })).length, 3, series);
  const distintas = [serie('12', '', '40'), serie('10', '', '50')];
  const juntas = juntarSeries(escrito({ distintas }));
  assert.deepEqual(juntas, escrito({ series: '2', ...distintas[0], distintas: null }));
  assert.equal(juntarSeries(juntas), juntas);
  // El ejercicio que se agrega abajo de una pirámide no la copia entera.
  const dias = agregarEjercicios([{ nombre: '', ejercicios: [escrito({ distintas })] }], 0, ['b']);
  assert.deepEqual(dias[0].ejercicios[1], { ejercicio: 'b', series: '2', repsMin: '12', repsMax: '', descanso: '90', peso: '', distintas: null, nota: null });
});

test('una rutina ya cargada se vuelve a escribir igual', async () => {
  const dias = [
    { nombre: 'Empuje', ejercicios: [plan(), plan({ ejercicio: await nuevoEjercicio(), ...enPiramide, descanso: null, nota: null })] },
    ...unDia('Tirón', { repsMin: 12, repsMax: 12, peso: null }),
  ];
  await cargar(dias);
  const escritos = escribirDias((await rutinaCargada(gimnasio, socio)).dias);
  assert.equal(escritos.length, TOPES.dias);
  assert.deepEqual(leerRutina(escritos.slice(0, 2)), { dias });
  assert.deepEqual(escritos[0].ejercicios[0], { ejercicio: press, series: '4', repsMin: '8', repsMax: '10', peso: '42,5', distintas: null, descanso: '90', nota: 'Despacio' });
});

test('el nombre del día se arma con los músculos que más trabaja', () => {
  for (const [musculos, nombre] of [
    [[], ''],
    [['biceps'], 'Bíceps'],
    [['biceps', 'pecho', 'biceps', 'abdominales'], 'Bíceps, pecho y abdominales'],
    [['cuadriceps', 'gluteos'], 'Cuádriceps y glúteos'],
    [['cuadriceps', 'isquiotibiales', 'gemelos'], 'Piernas'],
    [['pecho', 'gluteos', 'cuadriceps', 'gemelos'], 'Pecho y piernas'],
    [['pecho', 'espalda', 'biceps', 'triceps'], 'Pecho, espalda y brazos'],
    [['pecho', 'espalda', 'hombros', 'biceps'], 'Tren superior'],
    [['pecho', 'espalda', 'hombros', 'gluteos'], 'Cuerpo completo'],
  ]) {
    assert.equal(nombrarDia(musculos), nombre);
  }
  assert.deepEqual(Object.values(ZONAS).flat().sort(), Object.keys(MUSCULOS).sort()); // cada músculo está en una zona, y en una sola
});

test('el nombre que se arma solo entra siempre', () => {
  const musculos = Object.keys(MUSCULOS);
  for (const a of musculos) for (const b of musculos) for (const c of musculos) for (const d of musculos) {
    const nombre = nombrarDia([a, b, c, d]);
    assert.ok(nombre.length > 0 && nombre.length <= TOPES.nombre, nombre);
  }
});

test('el nombre se arma solo hasta que lo escriben, y sigue así al corregir la rutina', async () => {
  const catalogo = [{ id: 'a', principal: 'pecho' }, { id: 'b', principal: 'biceps' }];
  const [dia] = agregarEjercicios(DIAS_VACIOS, 0, ['a', 'b']);
  assert.equal(nombreDelDia(dia, catalogo), 'Pecho y bíceps');
  assert.equal(nombreDelDia({ ...dia, nombre: 'Lunes' }, catalogo), 'Lunes');
  assert.equal(nombreDelDia({ ...dia, nombre: '' }, catalogo), ''); // mientras lo borra

  await cargar([...unDia('Pecho'), ...unDia('Empuje')]);
  const escritos = escribirDias((await rutinaCargada(gimnasio, socio)).dias);
  assert.deepEqual(escritos.slice(0, 3).map(({ nombre }) => nombre), [null, 'Empuje', null]);
});

test('al corregir, deja de marcar solo eso', () => {
  const errores = { '1.nombre': 'x', '1.0.series': 'x', '1.0.peso': 'x', '10.nombre': 'x' };
  assert.deepEqual(Object.keys(sinErrores(errores, ['1.0.series'])), ['1.nombre', '1.0.peso', '10.nombre']);
  assert.deepEqual(Object.keys(sinErrores(errores, ['1'])), ['10.nombre']);
});

test('el peso se lee como lo diría el instructor', () => {
  const con = (...pesos) => describirPeso(pesos.map((peso) => ({ peso })));
  assert.equal(con(60, 60), '60 kg');
  assert.equal(con(42.5), '42,5 kg');
  assert.equal(con(40, 42.5, 45), '40 kg, 42,5 kg y 45 kg');
  assert.equal(con(null, 20), 'sin peso y 20 kg');
  assert.equal(con(null, null), '');
});
