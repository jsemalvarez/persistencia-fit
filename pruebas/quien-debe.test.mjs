// Prueba la lista de quién debe, contra la base local. Al terminar borra lo que creó. Cómo está cada cuota se prueba en cuota.test.mjs.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, dia, gimnasio, otro } from './ayuda.mjs';

const { quienDebe } = await import('@/servidor/quien-debe');

const planes = new Map();
for (const { id } of [gimnasio, otro]) planes.set(id, await agregar('planes', { gimnasio_id: id, nombre: 'Mensual', precio: 100, vencimiento: 'mes_desde_alta' }));

beforeEach(async () => {
  for (const tabla of ['suscripciones', 'socios']) await db.query(`delete from ${tabla} where gimnasio_id = any($1)`, [[gimnasio.id, otro.id]]);
});

/** Un socio con esas cuotas, cada una con sus días: [desde, hasta]. */
async function conCuotas(nombre, cuotas, { gimnasio_id = gimnasio.id, apellido = 'Prueba', ...cambios } = {}) {
  const socio_id = await agregar('socios', { gimnasio_id, nombre, apellido, fecha_alta: '2026-01-01' });
  for (const [desde, hasta] of cuotas) {
    await agregar('suscripciones', { gimnasio_id, socio_id, plan_id: planes.get(gimnasio_id), desde: dia(desde), hasta: dia(hasta), precio: 100, ...cambios });
  }
  return socio_id;
}

const nombres = (lista) => lista.map(({ nombre }) => nombre);
async function esperar({ vencidas = [], porVencer = [], deAntes = [] }) {
  const deben = await quienDebe(gimnasio);
  assert.deepEqual({ vencidas: nombres(deben.vencidas), porVencer: nombres(deben.porVencer), deAntes: nombres(deben.deAntes) }, { vencidas, porVencer, deAntes });
}

test('si nadie debe, no trae a nadie', async () => {
  await conCuotas('Sin ninguna', []);
  await conCuotas('Al día', [[-10, 20]]);
  await conCuotas('Por empezar', [[2, 32]]);
  await esperar({});
});

test('de cada uno trae el nombre y cómo está su cuota', async () => {
  const id = await conCuotas('Beto', [[-33, -3]], { apellido: 'Luna' });
  const { vencidas } = await quienDebe(gimnasio);
  assert.deepEqual(vencidas, [{ id, nombre: 'Beto', apellido: 'Luna', cuota: { estado: 'vencida', fecha: dia(-3), faltan: -3 } }]);
});

test('primero la que venció hace menos, y la que vence antes', async () => {
  await conCuotas('Venció hace 20', [[-50, -20]]);
  await conCuotas('Venció ayer', [[-31, -1]]);
  await conCuotas('Vence en 7', [[-23, 7]]);
  await conCuotas('Vence hoy', [[-30, 0]]);
  await esperar({ vencidas: ['Venció ayer', 'Venció hace 20'], porVencer: ['Vence hoy', 'Vence en 7'] });
});

test('los que vencen el mismo día van por apellido', async () => {
  await conCuotas('Ana', [[-31, -1]], { apellido: 'Zárate' });
  await conCuotas('Zoe', [[-31, -1]], { apellido: 'Acosta' });
  await esperar({ vencidas: ['Zoe', 'Ana'] });
});

test('las que vencieron hace más de un mes van aparte', async () => {
  await conCuotas('Hace un año', [[-395, -365]]);
  await conCuotas('Hace 32', [[-62, -32]]);
  await conCuotas('Hace 31', [[-61, -31]]);
  await esperar({ vencidas: ['Hace 31'], deAntes: ['Hace 32', 'Hace un año'] });
});

test('de uno que pagó muchas cuenta la última, y si ya pagó la que sigue no debe', async () => {
  await conCuotas('Vencida', [[-90, -60], [-60, -30], [-30, -2]]);
  await conCuotas('Ya pagó', [[-60, -28], [-28, 2], [2, 33]]);
  await esperar({ vencidas: ['Vencida'] });
});

test('una pausada o cancelada no debe', async () => {
  await conCuotas('Cancelada', [[-40, -10]], { cancelada_en: new Date() });
  const socio = await conCuotas('Pausada', [[-60, -30]]);
  const { rows } = await db.query('select id from suscripciones where socio_id = $1', [socio]);
  await agregar('suscripcion_pausas', { gimnasio_id: gimnasio.id, suscripcion_id: rows[0].id, desde: dia(-45) });
  await esperar({});
});

test('cada gimnasio ve solo a los suyos', async () => {
  await conCuotas('Del otro', [[-31, -1]], { gimnasio_id: otro.id });
  await conCuotas('De este', [[-31, -1]]);
  await esperar({ vencidas: ['De este'] });
  assert.deepEqual(nombres((await quienDebe(otro)).vencidas), ['Del otro']);
});
