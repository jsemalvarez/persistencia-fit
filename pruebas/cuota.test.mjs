// Prueba cómo está la cuota del socio, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agregar, db, dia, gimnasio, otro, socio } from './ayuda.mjs';

const { comoEsta, cuotaDelSocio, cuotasQueCuentan } = await import('@/servidor/cuota');
const { fechaCorta } = await import('@/comun/fecha');

const plan = await agregar('planes', { gimnasio_id: gimnasio.id, nombre: 'Mensual', precio: 100, vencimiento: 'mes_desde_alta' });

const suscribir = (desde, hasta, cambios) =>
  agregar('suscripciones', { gimnasio_id: gimnasio.id, socio_id: socio, plan_id: plan, desde: dia(desde), hasta: dia(hasta), precio: 100, ...cambios });
const pausar = (suscripcion, desde, hasta) =>
  agregar('suscripcion_pausas', { gimnasio_id: gimnasio.id, suscripcion_id: suscripcion, desde: dia(desde), hasta: hasta === undefined ? null : dia(hasta) });
const cancelada = { cancelada_en: new Date() };

async function esperar(estado, faltan) {
  const cuota = { estado, fecha: dia(faltan), faltan };
  assert.deepEqual(await cuotaDelSocio(gimnasio, socio), cuota);
  // La lista de quién debe las trae todas juntas y sin las que ya pasaron: tiene que decir lo mismo.
  const todas = await cuotasQueCuentan(gimnasio);
  assert.deepEqual(comoEsta(todas.filter((una) => una.socio === socio)), cuota);
}

test('sin ninguna cuota cargada no hay nada que mostrar', async () => {
  assert.equal(await cuotaDelSocio(gimnasio, socio), null);
});

for (const [estado, faltan] of [['activa', 8], ['por_vencer', 7], ['por_vencer', 0], ['vencida', -1]]) {
  test(`si faltan ${faltan} días está ${estado}`, async () => {
    await suscribir(-40, faltan);
    await esperar(estado, faltan);
  });
}

test('cada gimnasio elige con cuántos días avisa', async (t) => {
  t.after(() => db.query('update gimnasios set dias_aviso_vencimiento = default where id = $1', [gimnasio.id]));
  await db.query('update gimnasios set dias_aviso_vencimiento = 3 where id = $1', [gimnasio.id]);
  await suscribir(-20, 4);
  await esperar('activa', 4);
});

test('si ya pagó la que sigue, vence cuando termine esa', async () => {
  await suscribir(-27, 3);
  await suscribir(4, 34);
  await suscribir(35, 65);
  await esperar('activa', 65);
});

test('si entre una y otra quedan días sin cubrir, vence la primera', async () => {
  await suscribir(-27, 3);
  await suscribir(5, 35);
  await esperar('por_vencer', 3);
});

test('mientras sigue en pausa está pausada, aunque se haya pasado la fecha', async () => {
  await pausar(await suscribir(-60, -30), -45);
  await esperar('pausada', -45);
});

test('los días de pausa se suman al vencimiento', async () => {
  const suscripcion = await suscribir(-40, -5);
  await pausar(suscripcion, -30, -21);
  await esperar('por_vencer', 5);
  await pausar(suscripcion, -10, -1);
  await esperar('activa', 15);
});

test('el último día de la pausa todavía está pausada', async () => {
  await pausar(await suscribir(-20, 10), -3, 0);
  await esperar('pausada', -3);
});

test('una pausa que todavía no empezó no la pausa', async () => {
  await pausar(await suscribir(-20, 10), 1);
  await esperar('activa', 10);
});

test('si todavía no empezó, está pendiente', async () => {
  await suscribir(2, 32);
  await esperar('pendiente', 2);
});

test('si se le venció y ya pagó una que empieza después, vale la que empieza', async () => {
  await suscribir(-40, -10);
  await suscribir(2, 32);
  await esperar('pendiente', 2);
});

test('si la canceló, está cancelada desde ese día', async () => {
  await suscribir(-20, 10, cancelada);
  await esperar('cancelada', 0);
});

test('una cancelada no tapa a la que sigue corriendo', async () => {
  await suscribir(-20, 10);
  await suscribir(-20, 40, cancelada);
  await suscribir(11, 41, cancelada);
  await esperar('activa', 10);
});

test('el día va con el reloj del gimnasio', async () => {
  await suscribir(-30, -1);
  await esperar('vencida', -1);
  // En esa zona todavía es, por lo menos, el día anterior.
  const { estado } = await cuotaDelSocio({ ...gimnasio, zonaHoraria: 'Etc/GMT+12' }, socio);
  assert.equal(estado, 'por_vencer');
});

test('desde otro gimnasio no se ve la cuota', async () => {
  await suscribir(-20, 10);
  assert.equal(await cuotaDelSocio(otro, socio), null);
});

test('la fecha corta va sin ceros, y con el año si se lo piden', () => {
  assert.equal(fechaCorta('2027-01-05'), '5/1');
  assert.equal(fechaCorta('2025-12-30', { conAnio: true }), '30/12/25');
});
