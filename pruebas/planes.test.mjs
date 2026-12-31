// Prueba los planes que vende un gimnasio: cómo se escribe el precio, y crearlos y corregirlos contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { agregar, db, gimnasio, otro, socio } from './ayuda.mjs';

const { enPesos, escribirPrecio, leerPrecio, limpiarPlan, revisarPlan } = await import('@/comun/plan');
const { crearPlan, editarPlan, planDelGimnasio, planesDelGimnasio } = await import('@/servidor/planes');

const SIN_PERMISO = { code: '42501' };
const personal = (rol, donde = gimnasio) =>
  agregar('staff', { gimnasio_id: donde.id, rol, nombre: 'Carla', apellido: 'Prueba', email: `${rol}@${donde.nombre}.example.com` });
const admin = await personal('admin');
const instructor = await personal('instructor');
const adminDelOtro = await personal('admin', otro);

const mensual = (cambios) => ({ nombre: 'Mensual', precio: '40.000', vencimiento: 'mes_desde_alta', estado: 'activo', ...cambios });

beforeEach(() => db.query('delete from planes where gimnasio_id = any($1)', [[gimnasio.id, otro.id]]));

test('el precio se lee como se escribe acá, y si no se entiende no se adivina', () => {
  const casos = {
    40000: 40000, '40.000': 40000, ' $ 40.000 ': 40000, '1.250.000': 1250000, '40.000,5': 40000.5, '40000,50': 40000.5, 0: 0, '0,99': 0.99, '007': 7,
    '40.5': null, '40.50': null, '4.0000': null, '40,000': null, '40.000.50': null, '1,234,567': null, '-40': null, '40 mil': null, '': null, $: null, ',50': null, '1e5': null,
  };
  for (const [escrito, precio] of Object.entries(casos)) assert.equal(leerPrecio(escrito), precio, escrito);
});

test('el precio se muestra con sus puntos, y los centavos solo si tiene', () => {
  assert.deepEqual([0, 950, 40000, 1250000, 40000.5].map(escribirPrecio), ['0', '950', '40.000', '1.250.000', '40.000,50']);
  assert.deepEqual([40000, 40000.5].map((precio) => enPesos(precio).replace(/\s/g, ' ')), ['$ 40.000', '$ 40.000,50']);
  for (const precio of [0, 7, 999, 1000, 123456.78]) assert.equal(leerPrecio(escribirPrecio(precio)), precio);
});

test('los datos se guardan sin espacios de más, y dice qué hay que corregir', () => {
  assert.deepEqual(limpiarPlan(mensual({ nombre: '  Pase   libre ', precio: '$40000' })), mensual({ nombre: 'Pase libre' }));
  assert.equal(limpiarPlan(mensual({ precio: ' 40 mil ' })).precio, '40 mil'); // lo que no se entiende queda como estaba, para corregirlo
  assert.deepEqual(revisarPlan(mensual()), {});
  assert.deepEqual(revisarPlan(mensual({ precio: '0' })), {});
  const mal = { nombre: ['', 'x'.repeat(81)], precio: ['', '40 mil', '100.000.000'], vencimiento: ['', 'nunca', 'toString'], estado: ['', 'si'] };
  for (const [campo, valores] of Object.entries(mal)) {
    for (const valor of valores) assert.deepEqual(Object.keys(revisarPlan(mensual({ [campo]: valor }))), [campo], `${campo}: ${valor}`);
  }
});

test('el admin crea un plan y lo corrige', async () => {
  const { id } = await crearPlan(gimnasio, admin, mensual({ precio: '40.000,50' }));
  assert.deepEqual(await planDelGimnasio(gimnasio, id), { id, nombre: 'Mensual', precio: 40000.5, vencimiento: 'mes_desde_alta', activo: true });
  assert.deepEqual(await editarPlan(gimnasio, admin, id, mensual({ nombre: 'Pase libre', precio: '52.000', vencimiento: 'fin_de_mes', estado: 'retirado' })), { id });
  assert.deepEqual(await planDelGimnasio(gimnasio, id), { id, nombre: 'Pase libre', precio: 52000, vencimiento: 'fin_de_mes', activo: false });
});

test('la lista va por nombre, con los retirados al final, y sin los de otro gimnasio', async () => {
  await crearPlan(gimnasio, admin, mensual({ nombre: 'Anual', estado: 'retirado' }));
  await crearPlan(gimnasio, admin, mensual({ nombre: 'Trimestral' }));
  await crearPlan(gimnasio, admin, mensual());
  await crearPlan(otro, adminDelOtro, mensual({ nombre: 'Ajeno' }));
  assert.deepEqual((await planesDelGimnasio(gimnasio)).map(({ nombre }) => nombre), ['Mensual', 'Trimestral', 'Anual']);
});

test('un nombre no se repite aunque cambien las mayúsculas o las tildes, tampoco el de uno retirado', async () => {
  const { id } = await crearPlan(gimnasio, admin, mensual({ nombre: 'Básico', estado: 'retirado' }));
  const { id: suelto } = await crearPlan(gimnasio, admin, mensual());
  assert.deepEqual(await crearPlan(gimnasio, admin, mensual({ nombre: 'BASICO' })), { error: 'repetido' });
  assert.deepEqual(await editarPlan(gimnasio, admin, suelto, mensual({ nombre: 'basico' })), { error: 'repetido' });
  assert.deepEqual(await editarPlan(gimnasio, admin, id, mensual({ nombre: 'BÁSICO' })), { id }); // el suyo sí
  assert.ok('id' in (await crearPlan(otro, adminDelOtro, mensual({ nombre: 'Básico' }))));
});

test('un aumento no cambia las cuotas ya cargadas', async () => {
  const { id } = await crearPlan(gimnasio, admin, mensual());
  const cuota = await agregar('suscripciones', { gimnasio_id: gimnasio.id, socio_id: socio, plan_id: id, desde: '2026-01-01', hasta: '2026-02-01', precio: 40000 });
  await editarPlan(gimnasio, admin, id, mensual({ precio: '50.000', vencimiento: 'fin_de_mes' }));
  const { rows } = await db.query('select precio::float8, hasta::text from suscripciones where id = $1', [cuota]);
  assert.deepEqual(rows, [{ precio: 40000, hasta: '2026-02-01' }]);
  await db.query('delete from suscripciones where id = $1', [cuota]);
});

test('solo un admin, y solo en su gimnasio', async () => {
  const { id } = await crearPlan(gimnasio, admin, mensual());
  for (const quien of [instructor, adminDelOtro, socio]) {
    await assert.rejects(crearPlan(gimnasio, quien, mensual({ nombre: 'Otro' })), SIN_PERMISO);
    await assert.rejects(editarPlan(gimnasio, quien, id, mensual({ precio: '1' })), SIN_PERMISO);
  }
  assert.deepEqual(await editarPlan(otro, adminDelOtro, id, mensual({ precio: '1' })), { error: 'no_existe' });
  assert.equal(await planDelGimnasio(otro, id), null);
  for (const nada of ['nada', '00000000-0000-0000-0000-000000000000']) {
    assert.deepEqual(await editarPlan(gimnasio, admin, nada, mensual({ nombre: 'Otro' })), { error: 'no_existe' });
    assert.equal(await planDelGimnasio(gimnasio, nada), null);
  }
  assert.deepEqual((await planesDelGimnasio(gimnasio)).map(({ nombre, precio }) => [nombre, precio]), [['Mensual', 40000]]);
});
