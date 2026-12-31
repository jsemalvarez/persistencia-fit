// Prueba el perfil del socio: sus datos y el color que elige para la app, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { agregar, db, gimnasio, otro, socio } from './ayuda.mjs';

const { COLORES } = await import('@/comun/perfil');
const { comoSocio, enGimnasio } = await import('@/servidor/base');
const { elegirColor, perfilDelSocio } = await import('@/servidor/perfil');

const colorDe = async (id) => (await db.query('select color from socios where id = $1', [id])).rows[0].color;

test('el perfil trae el nombre y el correo con los que lo cargó el gimnasio', async () => {
  const id = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Nora', apellido: 'Díaz', email: `perfil@${gimnasio.nombre}.example.com`, fecha_alta: '2026-01-01' });
  assert.deepEqual(await perfilDelSocio(gimnasio, id), { nombre: 'Nora', apellido: 'Díaz', correo: `perfil@${gimnasio.nombre}.example.com` });
});

test('arranca en azul, y puede elegir cualquiera de los que ofrece la app', async () => {
  assert.equal(await colorDe(socio), COLORES[0]);
  for (const color of COLORES.toReversed()) {
    assert.deepEqual(await elegirColor(gimnasio, socio, color), { ok: true });
    assert.equal(await colorDe(socio), color);
  }
});

test('la app ofrece todos los que acepta la base, y cada uno tiene su luz', async () => {
  const { rows } = await db.query(`select pg_get_constraintdef(oid) as regla from pg_constraint where conname = 'socios_color_check'`);
  assert.deepEqual([...rows[0].regla.matchAll(/'(\w+)'/g)].map(([, color]) => color).sort(), COLORES.toSorted());
  const estilos = await readFile('src/app/globals.css', 'utf8');
  for (const color of COLORES) assert.match(estilos, new RegExp(`\\[data-color='${color}'\\] \\{\\s+--luz: #\\w{6};\\s+--contraste: #\\w{6};`), color);
});

test('un color que no existe no se guarda, y queda el que tenía', async () => {
  await elegirColor(gimnasio, socio, 'rojo');
  for (const color of ['', 'Rojo', 'celeste', '#ff4848', "azul'; --"]) assert.deepEqual(await elegirColor(gimnasio, socio, color), { error: 'color' });
  assert.equal(await colorDe(socio), 'rojo');
});

test('cambia solo el suyo: ni el de otro socio, ni desde otro gimnasio', async () => {
  const vecina = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Nora', apellido: 'Prueba', fecha_alta: '2026-01-01' });
  await elegirColor(gimnasio, socio, 'verde');
  assert.equal(await colorDe(vecina), 'azul');
  await assert.rejects(elegirColor(otro, socio, 'rojo'), { code: '42501' });
  assert.equal(await colorDe(socio), 'verde');
});

test('la base no deja cambiarlo por otro camino', async () => {
  await assert.rejects(enGimnasio(gimnasio.id, (app) => app.query('select elegir_color($1)', ['rojo'])), { code: '42501' }); // sin decir qué socio es
  const directo = (app) => app.query('update socios set color = $1 where id = $2', ['rojo', socio]);
  await assert.rejects(comoSocio(gimnasio.id, socio, directo), { code: '42501' });
  assert.equal(await colorDe(socio), 'azul');
});
