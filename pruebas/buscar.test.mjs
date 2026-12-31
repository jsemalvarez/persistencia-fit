// Prueba con qué coincide lo que se escribe en un buscador, sin la base.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { crearBusqueda } = await import('@/comun/texto');

const SOCIOS = ['Ferreyra Martín martin@example.com', 'Núñez María José majo.nunez@example.com', 'Paz Lucía ', 'Martínez Paz Bruno bruno@example.com'];
const encontrar = (buscado) => SOCIOS.filter(crearBusqueda(buscado)).map((socio) => socio.split(' ')[0]);

const CASOS = [
  ['', ['Ferreyra', 'Núñez', 'Paz', 'Martínez'], 'sin escribir nada, están todos'],
  ['   ', ['Ferreyra', 'Núñez', 'Paz', 'Martínez'], 'solo espacios, también'],
  ['ferr', ['Ferreyra'], 'una parte del apellido'],
  ['FERREYRA', ['Ferreyra'], 'en mayúsculas'],
  ['martin', ['Ferreyra', 'Martínez'], 'sin tilde encuentra las que la tienen'],
  ['lucía', ['Paz'], 'con tilde'],
  ['nunez', ['Núñez'], 'la eñe como ene'],
  ['Martín Ferreyra', ['Ferreyra'], 'nombre y apellido, en cualquier orden'],
  ['ferreyra  mar ', ['Ferreyra'], 'con espacios de más'],
  ['paz bruno', ['Martínez'], 'tienen que estar todas las palabras'],
  ['majo.nunez@', ['Núñez'], 'por el correo'],
  ['jose maria', ['Núñez'], 'con dos nombres'],
  ['zzz', [], 'ninguno'],
  ['.*', [], 'los símbolos no son comodines'],
];

for (const [buscado, quienes, caso] of CASOS) {
  test(`${caso}: "${buscado}"`, () => assert.deepEqual(encontrar(buscado), quienes));
}
