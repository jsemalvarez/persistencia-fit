// Prueba ver lo que pagó un socio y quitar una cuota mal cargada, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agregar, dia, gimnasio, otro, socio } from './ayuda.mjs';

const { sigueEl, venceEl } = await import('@/comun/cuota');
const { antesDeCargar, cargarCuota } = await import('@/servidor/cargar-cuota');
const { cuotaDelSocio } = await import('@/servidor/cuota');
const { pagosDelSocio, quitarCuota } = await import('@/servidor/pagos');

const SIN_PERMISO = { code: '42501' };
const NADIE = '00000000-0000-0000-0000-000000000000';
const personal = (rol, nombre, donde = gimnasio) =>
  agregar('staff', { gimnasio_id: donde.id, rol, nombre, apellido: 'Prueba', email: `${nombre.toLowerCase()}@${donde.nombre}.example.com` });
const carla = await personal('admin', 'Carla');
const nora = await personal('admin', 'Nora');
const instructor = await personal('instructor', 'Diego');
const adminDelOtro = await personal('admin', 'Carla', otro);
const mensual = await agregar('planes', { gimnasio_id: gimnasio.id, nombre: 'Mensual', precio: 40000, vencimiento: 'mes_desde_alta' });
const deFinDeMes = await agregar('planes', { gimnasio_id: gimnasio.id, nombre: 'Calendario', precio: 50000, vencimiento: 'fin_de_mes' });

const cargar = (cambios) => cargarCuota(gimnasio, carla, socio, { plan: mensual, precio: '40.000', medio: 'efectivo', desde: dia(0), ...cambios });
const yaPago = (desde, hasta, cambios) =>
  agregar('suscripciones', { gimnasio_id: gimnasio.id, socio_id: socio, plan_id: mensual, desde: dia(desde), hasta: dia(hasta), precio: 100, ...cambios });
const quitar = (cuota, quien = carla) => quitarCuota(gimnasio, quien, socio, cuota);
const ver = () => pagosDelSocio(gimnasio, socio);
const ultima = async () => (await ver()).ultima.id;
const HOY = { quien: 'Carla Prueba', dia: dia(0) };

test('sin pagos no hay nada para quitar', async () => {
  assert.deepEqual(await ver(), { cuota: null, pagos: [], ultima: null });
});

test('muestra qué pagó, con qué y quién lo cargó, de la más nueva a la más vieja', async () => {
  const vieja = await yaPago(-60, -30, { precio: 90 }); // cargada sin su pago
  const { hasta } = await cargar({ precio: '35.000,50', medio: 'transferencia' });
  const { pagos, cuota, ultima } = await ver();
  assert.deepEqual(pagos, [
    { id: ultima.id, plan: 'Mensual', desde: dia(0), vence: hasta, cancelada: false, monto: 35000.5, medio: 'transferencia', cargo: HOY, quito: null },
    { id: vieja, plan: 'Mensual', desde: dia(-60), vence: dia(-30), cancelada: false, monto: 90, medio: null, cargo: null, quito: null },
  ]);
  assert.equal(cuota.fecha, hasta);
  assert.deepEqual([ultima.sinElla.estado, ultima.sinElla.fecha], ['vencida', dia(-30)]);
});

test('al quitarla, el socio queda como si no se hubiera cargado, y se sabe quién la quitó', async () => {
  await yaPago(-35, -5);
  const { hasta } = await cargar({ desde: dia(-5) });
  const { sinElla, id } = (await ver()).ultima;
  assert.deepEqual(await quitar(id, nora), { ok: true });
  const { pagos, cuota, ultima } = await ver();
  assert.deepEqual(cuota, sinElla);
  assert.deepEqual(cuota, await cuotaDelSocio(gimnasio, socio));
  assert.deepEqual([cuota.estado, cuota.fecha], ['vencida', dia(-5)]);
  assert.deepEqual(pagos[0], {
    id, plan: 'Mensual', desde: dia(-5), vence: hasta, cancelada: false, monto: 40000, medio: 'efectivo', cargo: HOY, quito: { quien: 'Nora Prueba', dia: dia(0) },
  });
  assert.equal(ultima.id, pagos[1].id);
});

test('si era la única, queda sin cuota', async () => {
  await cargar();
  const { ultima } = await ver();
  assert.equal(ultima.sinElla, null);
  assert.deepEqual(await quitar(ultima.id), { ok: true });
  assert.equal(await cuotaDelSocio(gimnasio, socio), null);
  assert.deepEqual(await antesDeCargar(gimnasio, socio), { hoy: dia(0), vence: null, plan: null });
  assert.equal((await ver()).ultima, null);
});

test('después se carga bien, en los mismos días, y la buena va primera', async () => {
  await yaPago(-35, -5);
  await cargar({ desde: dia(-5), medio: 'tarjeta' });
  const mala = await ultima();
  await quitar(mala);
  const { hasta } = await cargar({ desde: dia(-5) });
  assert.equal(hasta, venceEl('mes_desde_alta', dia(-5)));
  const { pagos, ultima: buena } = await ver();
  assert.deepEqual(pagos.map(({ id, medio, quito }) => [id, medio, quito !== null]), [[buena.id, 'efectivo', false], [mala, 'tarjeta', true], [pagos[2].id, null, false]]);
});

test('se quitan de la última para atrás', async () => {
  const primera = await yaPago(-35, -5);
  const { hasta } = await cargar({ desde: dia(-5) });
  const segunda = await ultima();
  await cargar({ desde: hasta });
  const tercera = await ultima();
  for (const anterior of [primera, segunda]) assert.deepEqual(await quitar(anterior), { error: 'no_es_la_ultima' });
  for (const cual of [tercera, segunda, primera]) assert.deepEqual(await quitar(cual), { ok: true });
  assert.equal(await cuotaDelSocio(gimnasio, socio), null);
});

test('la última es la misma en la pantalla y en la base, aunque dos empiecen el mismo día', async () => {
  // Una de fin de mes que cubre solo el último día, y la mensual que la sigue desde ese mismo día.
  const finDeMes = venceEl('fin_de_mes', dia(0));
  await yaPago(0, 0, { plan_id: deFinDeMes, desde: finDeMes, hasta: finDeMes });
  await yaPago(0, 0, { desde: sigueEl('mes_desde_alta', finDeMes), hasta: venceEl('mes_desde_alta', finDeMes) });
  // Y una cancelada con otra en su lugar.
  await yaPago(200, 230, { cancelada_en: new Date() });
  await yaPago(200, 220);
  for (let quedan = 4; quedan > 0; quedan -= 1) {
    const { cuota, ultima } = await ver();
    assert.ok(cuota);
    assert.deepEqual(await quitar(ultima.id), { ok: true }, `quedan ${quedan}`);
    assert.deepEqual((await ver()).cuota, ultima.sinElla);
  }
  assert.equal((await ver()).ultima, null);
});

test('una quitada no se quita dos veces, ni una que no es de ese socio', async () => {
  await cargar();
  const id = await ultima();
  const ana = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Otra', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  assert.deepEqual(await quitarCuota(gimnasio, carla, ana, id), { error: 'no_existe' });
  assert.deepEqual(await quitarCuota(otro, adminDelOtro, socio, id), { error: 'no_existe' });
  for (const nada of ['nada', NADIE]) {
    assert.deepEqual(await quitar(nada), { error: 'no_existe' });
    assert.deepEqual(await quitarCuota(gimnasio, carla, nada, id), { error: 'no_existe' });
  }
  const dos = await Promise.all([quitar(id), quitar(id, nora)]);
  assert.deepEqual(dos.map((resultado) => 'ok' in resultado).sort(), [false, true]);
  assert.deepEqual(await quitar(id), { error: 'no_existe' });
});

test('si otro admin carga la que sigue mientras se quita, no quedan días sin cubrir', async () => {
  const { hasta } = await cargar();
  const id = await ultima();
  const [quitada, cargada] = await Promise.all([quitar(id), cargar({ desde: hasta })]);
  // Gana uno de los dos: o se quitó antes de cargar la otra, o la otra ya estaba y no se pudo quitar.
  assert.ok('hasta' in cargada);
  if ('error' in quitada) assert.equal(quitada.error, 'no_es_la_ultima');
  assert.equal((await ver()).pagos.filter(({ quito }) => !quito).length, 'ok' in quitada ? 1 : 2);
});

test('solo la quita un admin de ese gimnasio', async () => {
  await cargar();
  const id = await ultima();
  for (const quien of [instructor, adminDelOtro, socio]) await assert.rejects(quitar(id, quien), SIN_PERMISO);
  assert.equal(await ultima(), id);
  assert.deepEqual((await pagosDelSocio(otro, socio)).pagos, []);
});
