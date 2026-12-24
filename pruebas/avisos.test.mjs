// Prueba qué aviso del gimnasio se muestra, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, dia, gimnasio, otro } from './ayuda.mjs';

const { ultimoAviso } = await import('@/servidor/avisos');

beforeEach(() => db.query('delete from avisos where gimnasio_id = $1', [gimnasio.id]));

const avisar = (texto, desde, hasta) =>
  agregar('avisos', { gimnasio_id: gimnasio.id, texto, desde: dia(desde), hasta: hasta === undefined ? null : dia(hasta) });

test('sin avisos no hay nada que mostrar', async () => {
  assert.equal(await ultimoAviso(gimnasio), null);
});

test('se ve el más nuevo, aunque uno anterior dure más', async () => {
  await avisar('Nuevo', -1, 3);
  await avisar('Viejo', -10);
  assert.equal(await ultimoAviso(gimnasio), 'Nuevo');
});

test('si hay dos del mismo día, se ve el último que cargaron', async () => {
  await avisar('Primero', 0);
  await avisar('Segundo', 0);
  assert.equal(await ultimoAviso(gimnasio), 'Segundo');
});

test('se ve hasta su último día; después vuelve el anterior', async () => {
  await avisar('Viejo', -10);
  await avisar('Termina hoy', -2, 0);
  assert.equal(await ultimoAviso(gimnasio), 'Termina hoy');
  await db.query(`update avisos set hasta = hasta - 1 where texto = 'Termina hoy' and gimnasio_id = $1`, [gimnasio.id]);
  assert.equal(await ultimoAviso(gimnasio), 'Viejo');
});

test('el que empieza mañana todavía no se ve', async () => {
  await avisar('Mañana', 1);
  assert.equal(await ultimoAviso(gimnasio), null);
});

test('el día va con el reloj del gimnasio', async () => {
  await avisar('Empieza hoy', 0);
  assert.equal(await ultimoAviso(gimnasio), 'Empieza hoy');
  // En esa zona todavía es, por lo menos, el día anterior.
  assert.equal(await ultimoAviso({ ...gimnasio, zonaHoraria: 'Etc/GMT+12' }), null);
});

test('otro gimnasio no lo ve', async () => {
  await avisar('Solo de este gimnasio', 0);
  assert.equal(await ultimoAviso(otro), null);
});
