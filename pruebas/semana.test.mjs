// Prueba los días que vino el socio en la semana, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agregar, db, gimnasio, otro, socio, ZONA } from './ayuda.mjs';

const { semanaDelSocio } = await import('@/servidor/semana');

const { hoy, lunes } = (
  await db.query(
    `select extract(isodow from ahora)::int - 1 as hoy, date_trunc('week', ahora) at time zone $1 as lunes
     from (select now() at time zone $1 as ahora) a`,
    [ZONA],
  )
).rows[0];

const entrar = (cuando) => agregar('ingresos', { gimnasio_id: gimnasio.id, socio_id: socio, entro_en: cuando });
/** Tantos días y horas después del comienzo del lunes. */
const momento = (dias, horas = 0) => new Date(lunes.getTime() + (dias * 24 + horas) * 3_600_000);
const vino = async () => (await semanaDelSocio(gimnasio, socio)).vino;

test('sin ingresos ni rutina, la semana está vacía y no hay meta', async () => {
  assert.deepEqual(await semanaDelSocio(gimnasio, socio), { vino: [], hoy, entro: null, meta: null });
});

test('dice a qué hora entró hoy: ni la de ayer ni, si vino dos veces, la primera', async () => {
  const entro = async () => (await semanaDelSocio(gimnasio, socio)).entro;
  await entrar(new Date(momento(hoy).getTime() - 1));
  assert.equal(await entro(), null);
  await entrar(momento(hoy));
  assert.equal(await entro(), '00:00');
  const recien = new Date();
  await entrar(recien);
  assert.equal(await entro(), new Intl.DateTimeFormat('es-AR', { timeStyle: 'short', hourCycle: 'h23', timeZone: ZONA }).format(recien));
});

test('van los días en orden, y uno solo aunque haya entrado dos veces', async () => {
  await entrar(momento(4, 18));
  await entrar(momento(0, 9));
  await entrar(momento(0, 19));
  assert.deepEqual(await vino(), [0, 4]);
});

test('la semana empieza el lunes a las 0 y termina el domingo a la medianoche', async () => {
  await entrar(new Date(momento(0).getTime() - 1));
  await entrar(momento(7));
  assert.deepEqual(await vino(), []);
  await entrar(momento(0));
  await entrar(new Date(momento(7).getTime() - 1));
  assert.deepEqual(await vino(), [0, 6]);
});

test('la meta sale de la rutina activa, no de una anterior', async () => {
  const rutina = { gimnasio_id: gimnasio.id, socio_id: socio, desde: '2026-01-01' };
  await agregar('rutinas', { ...rutina, dias_por_semana: 5, activa: false });
  assert.equal((await semanaDelSocio(gimnasio, socio)).meta, null);
  await agregar('rutinas', { ...rutina, dias_por_semana: 3 });
  assert.equal((await semanaDelSocio(gimnasio, socio)).meta, 3);
});

test('un entrenamiento sin check-in no cuenta', async () => {
  await agregar('sesiones', { gimnasio_id: gimnasio.id, socio_id: socio, inicio: momento(hoy) });
  assert.deepEqual(await vino(), []);
});

test('el día va con el reloj del gimnasio', async () => {
  await entrar(new Date());
  // Entre estas dos zonas hay 26 horas: nunca es el mismo día.
  const enOtraZona = await semanaDelSocio({ ...gimnasio, zonaHoraria: 'Etc/GMT+12' }, socio);
  assert.notEqual(enOtraZona.hoy, hoy);
  assert.deepEqual(enOtraZona.vino, [enOtraZona.hoy]);
  assert.deepEqual(await vino(), [hoy]);
});

test('desde otro gimnasio no se ve la semana', async () => {
  await entrar(new Date());
  assert.deepEqual((await semanaDelSocio(otro, socio)).vino, []);
});
