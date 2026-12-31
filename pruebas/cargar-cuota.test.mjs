// Prueba cargarle la cuota a un socio: qué días cubre, qué se acepta y qué queda guardado, contra la base local. Al terminar borra lo que creó.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agregar, db, dia, gimnasio, otro, socio } from './ayuda.mjs';

const { limitesDeLaCuota, revisarCuota, seEncima, sigueEl, venceEl } = await import('@/comun/cuota');
const { esFecha, fechaConMes } = await import('@/comun/fecha');
const { antesDeCargar, cargarCuota } = await import('@/servidor/cargar-cuota');
const { cuotaDelSocio } = await import('@/servidor/cuota');

const SIN_PERMISO = { code: '42501' };
const personal = (rol, donde = gimnasio) =>
  agregar('staff', { gimnasio_id: donde.id, rol, nombre: 'Carla', apellido: 'Prueba', email: `${rol}@${donde.nombre}.example.com` });
const admin = await personal('admin');
const instructor = await personal('instructor');
const adminDelOtro = await personal('admin', otro);
const plan = (nombre, vencimiento, cambios) => agregar('planes', { gimnasio_id: gimnasio.id, nombre, precio: 40000, vencimiento, ...cambios });
const mensual = await plan('Mensual', 'mes_desde_alta');
const deFinDeMes = await plan('Calendario', 'fin_de_mes');
const retirado = await plan('Viejo', 'mes_desde_alta', { activo: false });
const ajeno = await plan('Ajeno', 'mes_desde_alta', { gimnasio_id: otro.id });

const datos = (cambios) => ({ plan: mensual, precio: '40.000', medio: 'efectivo', desde: dia(0), ...cambios });
const cargar = (cambios, quien = admin) => cargarCuota(gimnasio, quien, socio, datos(cambios));
const yaPago = (desde, hasta, cambios) =>
  agregar('suscripciones', { gimnasio_id: gimnasio.id, socio_id: socio, plan_id: mensual, desde: dia(desde), hasta: dia(hasta), precio: 100, ...cambios });
const guardadas = async () =>
  (await db.query(
    `select s.desde::text, s.hasta::text, s.precio::float8, p.monto::float8, p.medio, p.fecha::text, p.cargado_por
     from suscripciones s left join pagos p on p.suscripcion_id = s.id where s.socio_id = $1 order by s.desde`,
    [socio],
  )).rows;

test('al mes, vence el mismo día del mes que viene, o el último si ese mes no llega', () => {
  const casos = {
    '2026-04-14': '2026-05-14', '2026-12-30': '2027-01-30', '2027-01-31': '2027-02-28', '2028-01-31': '2028-02-29',
    '2027-01-29': '2027-02-28', '2027-02-28': '2027-03-28', '2027-03-31': '2027-04-30', '2026-12-01': '2027-01-01',
  };
  for (const [desde, hasta] of Object.entries(casos)) assert.equal(venceEl('mes_desde_alta', desde), hasta, desde);
});

test('a fin de mes, vence el último día de ese mes', () => {
  const casos = { '2026-04-14': '2026-04-30', '2026-12-31': '2026-12-31', '2027-02-01': '2027-02-28', '2028-02-10': '2028-02-29', '2026-12-01': '2026-12-31' };
  for (const [desde, hasta] of Object.entries(casos)) assert.equal(venceEl('fin_de_mes', desde), hasta, desde);
});

test('la que sigue conserva el día de siempre, y la de fin de mes arranca el día siguiente', () => {
  assert.equal(sigueEl('mes_desde_alta', '2026-05-14'), '2026-05-14');
  assert.equal(venceEl('mes_desde_alta', sigueEl('mes_desde_alta', '2026-05-14')), '2026-06-14');
  assert.equal(sigueEl('fin_de_mes', '2026-12-31'), '2027-01-01');
  assert.equal(venceEl('fin_de_mes', sigueEl('fin_de_mes', '2026-12-31')), '2027-01-31');
});

test('una fecha es un día que existe, y se dice con el año solo si está lejos', () => {
  for (const mal of ['', 'hoy', '2026-02-30', '2026-13-01', '26-01-01', '2026-1-1', '2026-01-01T00:00', '30/12/2026']) assert.equal(esFecha(mal), false, mal);
  assert.equal(esFecha('2028-02-29'), true);
  assert.deepEqual(['2027-01-30', '2026-05-01', '2025-12-30'].map((fecha) => fechaConMes(fecha, '2026-12-30')), ['30 de enero', '1 de mayo', '30 de diciembre de 2025']);
});

test('dice qué hay que corregir, y hasta dónde puede empezar', () => {
  const antes = { hoy: '2026-12-30', vence: null, plan: null };
  const buenos = { plan: mensual, precio: '40.000', medio: 'efectivo', desde: '2026-12-30' };
  const mal = (cambios, cuando = antes) => Object.keys(revisarCuota({ ...buenos, ...cambios }, cuando));
  assert.deepEqual(mal(), []);
  for (const [campo, valores] of Object.entries({ plan: [''], precio: ['', '40.5'], medio: ['', 'cheque', 'toString'], desde: ['', '2026-02-30', '2025-12-29', '2027-01-31'] })) {
    for (const valor of valores) assert.deepEqual(mal({ [campo]: valor }), [campo], `${campo}: ${valor}`);
  }
  assert.deepEqual(limitesDeLaCuota(antes), { min: '2025-12-30', max: '2027-01-30' });
  assert.equal(limitesDeLaCuota({ ...antes, vence: '2027-03-10' }).max, '2027-04-10'); // el que pagó por adelantado puede seguir pagando
  assert.equal(limitesDeLaCuota({ ...antes, vence: '2026-10-10' }).max, '2027-01-30');
});

test('un socio sin cuota queda al día desde hoy, y queda anotado el pago y quién lo cargó', async () => {
  assert.deepEqual(await antesDeCargar(gimnasio, socio), { hoy: dia(0), vence: null, plan: null });
  const hasta = venceEl('mes_desde_alta', dia(0));
  assert.deepEqual(await cargar({ precio: '35.000,50', medio: 'transferencia' }), { hasta });
  assert.deepEqual(await guardadas(), [
    { desde: dia(0), hasta, precio: 35000.5, monto: 35000.5, medio: 'transferencia', fecha: dia(0), cargado_por: admin },
  ]);
  const cuota = await cuotaDelSocio(gimnasio, socio);
  assert.deepEqual([cuota.estado, cuota.fecha], ['activa', hasta]);
  assert.deepEqual(await antesDeCargar(gimnasio, socio), { hoy: dia(0), vence: hasta, plan: mensual });
});

test('si paga tarde puede seguir desde que venció, o empezar hoy', async () => {
  await yaPago(-35, -5);
  assert.equal((await cuotaDelSocio(gimnasio, socio)).estado, 'vencida');
  const hasta = venceEl('mes_desde_alta', dia(-5));
  assert.deepEqual(await cargar({ desde: dia(-5) }), { hasta });
  assert.equal((await cuotaDelSocio(gimnasio, socio)).fecha, hasta);
  await db.query('delete from pagos where gimnasio_id = $1', [gimnasio.id]);
  await db.query('delete from suscripciones where socio_id = $1 and hasta > $2', [socio, dia(0)]);
  assert.deepEqual(await cargar(), { hasta: venceEl('mes_desde_alta', dia(0)) });
});

test('si paga antes, la nueva sigue a la que tiene y ve el vencimiento de la nueva', async () => {
  await yaPago(-20, 10);
  const hasta = venceEl('mes_desde_alta', dia(10));
  assert.deepEqual(await cargar({ desde: dia(10) }), { hasta });
  const cuota = await cuotaDelSocio(gimnasio, socio);
  assert.deepEqual([cuota.estado, cuota.fecha], ['activa', hasta]);
});

test('no se encima con la que ya tiene, ni se carga dos veces la misma', async () => {
  await yaPago(-20, 10);
  for (const desde of [dia(-30), dia(0), dia(9)]) assert.deepEqual(await cargar({ desde }), { error: 'encimada' }, desde);
  await cargar({ desde: dia(10) });
  assert.deepEqual(await cargar({ desde: dia(10) }), { error: 'encimada' });
  assert.equal((await guardadas()).length, 2);
});

test('la de fin de mes tampoco se repite el último día, y la app avisa lo mismo que la base', async () => {
  const finDeMes = venceEl('fin_de_mes', dia(0));
  await cargar({ plan: deFinDeMes });
  assert.deepEqual(await cargar({ plan: deFinDeMes, desde: finDeMes }), { error: 'encimada' });
  const antes = await antesDeCargar(gimnasio, socio);
  assert.equal(antes.vence, finDeMes);
  assert.equal(seEncima(antes, finDeMes, finDeMes), true);
  const desde = sigueEl('fin_de_mes', finDeMes);
  assert.equal(seEncima(antes, desde, venceEl('fin_de_mes', desde)), false);
  assert.deepEqual(await cargar({ plan: deFinDeMes, desde }), { hasta: venceEl('fin_de_mes', desde) });
});

test('dos admins a la vez no cargan dos veces el mismo mes', async () => {
  const resultados = await Promise.all([cargar(), cargar(), cargar()]);
  assert.equal(resultados.filter((resultado) => 'hasta' in resultado).length, 1);
  assert.equal((await guardadas()).length, 1);
});

test('los días de pausa corren desde cuándo sigue, y una cancelada no cuenta', async () => {
  const pausada = await yaPago(-40, -10);
  await agregar('suscripcion_pausas', { gimnasio_id: gimnasio.id, suscripcion_id: pausada, desde: dia(-30), hasta: dia(-26) });
  await yaPago(-10, 20, { cancelada_en: new Date() });
  assert.equal((await antesDeCargar(gimnasio, socio)).vence, dia(-5));
  assert.deepEqual(await cargar({ desde: dia(-6) }), { error: 'encimada' });
  assert.ok('hasta' in (await cargar({ desde: dia(-5) })));
});

test('con datos que faltan o están mal, o un plan que no se vende, no guarda nada', async () => {
  for (const mal of [{ precio: '' }, { precio: '-1' }, { medio: 'cheque' }, { desde: 'hoy' }, { desde: dia(-366) }, { desde: dia(32) }]) {
    assert.deepEqual(await cargar(mal), { error: 'datos' }, JSON.stringify(mal));
  }
  for (const malo of [retirado, ajeno, 'nada', '00000000-0000-0000-0000-000000000000']) assert.deepEqual(await cargar({ plan: malo }), { error: 'plan' }, malo);
  assert.deepEqual(await guardadas(), []);
});

test('solo un admin, y solo a los socios de su gimnasio', async () => {
  for (const quien of [instructor, adminDelOtro, socio]) await assert.rejects(cargar({}, quien), SIN_PERMISO);
  assert.deepEqual(await cargarCuota(otro, adminDelOtro, socio, datos({ plan: ajeno })), { error: 'no_existe' });
  assert.deepEqual(await cargarCuota(gimnasio, admin, 'nada', datos()), { error: 'no_existe' });
  assert.deepEqual(await guardadas(), []);
});
