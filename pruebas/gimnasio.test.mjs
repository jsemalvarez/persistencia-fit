// Prueba cómo se arma la dirección de un gimnasio y qué datos se aceptan. No usa la base.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aDireccion, direccionSugerida, limpiarGimnasio, revisarGimnasio } from '@/comun/gimnasio';

const BIEN = { nombre: 'Gimnasio Norte', direccion: 'norte', adminNombre: 'Laura', adminApellido: 'Prueba', adminCorreo: 'laura@example.com' };

for (const [nombre, direccion] of [
  ['Gimnasio Vértice', 'vertice'],
  ['GYM Peñarol  Sur', 'penarol-sur'],
  ['Gimnasio', 'gimnasio'],
  ['Fuerza & Salud!', 'fuerza-salud'],
  ['24/7 Fitness', '24-7-fitness'],
  ['  ', ''],
]) {
  test(`para "${nombre}" propone "${direccion}"`, () => assert.equal(direccionSugerida(nombre), direccion));
}

test('mientras se escribe la dirección se puede poner un guion, y al guardar no queda suelto', () => {
  assert.equal(aDireccion('Club '), 'club-');
  assert.equal(limpiarGimnasio({ ...BIEN, direccion: 'club-' }).direccion, 'club');
});

test('la dirección propuesta siempre se acepta, aunque el nombre sea larguísimo', () => {
  const direccion = direccionSugerida(`${'a'.repeat(39)} bcd`);
  assert.deepEqual(revisarGimnasio({ ...BIEN, direccion }), {});
});

test('limpia los espacios de más y las mayúsculas del correo', () => {
  const datos = limpiarGimnasio({ nombre: ' Gimnasio  Norte ', direccion: ' Norte', adminNombre: 'Laura ', adminApellido: ' Prueba', adminCorreo: ' Laura@Example.com ' });
  assert.deepEqual(datos, BIEN);
  assert.deepEqual(revisarGimnasio(datos), {});
});

for (const [campo, valores] of Object.entries({
  nombre: ['', 'a'.repeat(81)],
  direccion: ['', 'con espacio', 'ñandu', '-a', 'a--b', 'a.b', 'a'.repeat(41)],
  adminNombre: ['', 'a'.repeat(81)],
  adminApellido: [''],
  adminCorreo: ['', 'laura', 'laura@example'],
})) {
  test(`dice qué corregir en ${campo}`, () => {
    for (const valor of valores) assert.deepEqual(Object.keys(revisarGimnasio({ ...BIEN, [campo]: valor })), [campo], valor);
  });
}
