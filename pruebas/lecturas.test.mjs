// Prueba qué hace la entrada con lo que ve la cámara: cuándo manda un código, a quién saluda y hasta cuándo. No usa la base.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const { crearLector } = await import('@/app/entrada/lecturas');

const CADA = 100; // milisegundos entre una imagen y la que sigue

let respuestas; // de cada código: a quién saluda, o por qué no
let mandados;
let cartel;
let mirar;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000_000 });
  respuestas = {};
  mandados = [];
  cartel = null;
  mirar = crearLector(
    async (codigo) => {
      mandados.push(codigo);
      return respuestas[codigo] ?? { motivo: 'pase' };
    },
    (nuevo) => {
      cartel = nuevo && (nuevo.entrada?.nombre ?? nuevo.motivo);
    },
  );
});

const pasa = (nombre, ingreso = nombre) => ({ datos: { nombre, ingreso } });

/** Lo que ve la cámara durante ese rato: un código, o nada. */
async function ver(codigo, segundos) {
  for (let i = 0; i < segundos * 10; i += 1) {
    mirar(codigo);
    await new Promise((seguir) => setImmediate(seguir)); // que llegue la respuesta
    mock.timers.tick(CADA);
  }
}

test('manda el código una sola vez aunque el celular siga ahí, y el saludo queda hasta que se va', async () => {
  respuestas.uno = pasa('Ana');
  await ver('uno', 20);
  assert.deepEqual([mandados, cartel], [['uno'], 'Ana']);
  await ver(null, 1);
  assert.equal(cartel, 'Ana');
  await ver(null, 1);
  assert.equal(cartel, null);
});

test('si lo muestra apenas un momento, el saludo se lee igual', async () => {
  respuestas.uno = pasa('Ana');
  await ver('uno', 0.1);
  await ver(null, 4.5);
  assert.equal(cartel, 'Ana');
  await ver(null, 1);
  assert.equal(cartel, null);
});

test('el que viene atrás no espera a que se vaya el saludo', async () => {
  respuestas.uno = pasa('Ana');
  respuestas.dos = pasa('Beto');
  await ver('uno', 1);
  await ver('dos', 0.1);
  assert.equal(cartel, 'Beto');
});

test('si el código cambia con el celular ahí, no la saluda de nuevo; si se va y vuelve, sí', async () => {
  respuestas.uno = pasa('Ana', 'visita');
  respuestas.dos = { datos: { nombre: 'Ana, otra vez', ingreso: 'visita' } };
  await ver('uno', 2);
  await ver('dos', 2);
  assert.deepEqual([mandados, cartel], [['uno', 'dos'], 'Ana']);
  await ver(null, 3);
  await ver('dos', 0.1);
  assert.deepEqual([mandados, cartel], [['uno', 'dos', 'dos'], 'Ana, otra vez']);
});

test('aunque la cámara se pierda algunas imágenes, no lo manda otra vez', async () => {
  respuestas.uno = pasa('Ana');
  for (let i = 0; i < 5; i += 1) {
    await ver('uno', 0.2);
    await ver(null, 1);
  }
  assert.deepEqual(mandados, ['uno']);
});

test('un código que no sirve se manda una vez, y avisa', async () => {
  await ver('viejo', 8);
  assert.deepEqual([mandados, cartel], [['viejo'], 'pase']);
});

test('sin conexión prueba de nuevo cada tres segundos, hasta que lo deja pasar', async () => {
  respuestas.uno = { motivo: 'conexion' };
  await ver('uno', 4);
  assert.deepEqual([mandados.length, cartel], [2, 'conexion']);
  respuestas.uno = pasa('Ana');
  await ver('uno', 3);
  assert.deepEqual([mandados.length, cartel], [3, 'Ana']);
});

test('si se corta la conexión justo cuando cambia el código, después la saluda otra vez', async () => {
  respuestas.uno = pasa('Ana', 'visita');
  respuestas.dos = { motivo: 'conexion' };
  await ver('uno', 1);
  await ver('dos', 1);
  assert.equal(cartel, 'conexion');
  respuestas.dos = pasa('Ana', 'visita');
  await ver('dos', 3);
  assert.equal(cartel, 'Ana');
});
