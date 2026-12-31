// Prueba cómo se arma el correo con el código. No manda ninguno: la conexión con Resend es de mentira.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { mandarCodigo } from '@/servidor/correo';

const DATOS = { para: 'ana@correo.com', codigo: '123456', firma: 'Gimnasio Vértice', minutos: 10 };
let pedidos;
let respuesta;

beforeEach(() => {
  Object.assign(process.env, { CORREO: 'resend', RESEND_API_KEY: 're_prueba', CORREO_DESDE: 'fit@correo.com' });
  delete process.env.ETAPA;
  pedidos = [];
  respuesta = () => Response.json({ id: 'x' });
  mock.method(globalThis, 'fetch', async (url, { headers, body }) => {
    pedidos.push({ url, headers, ...JSON.parse(body) });
    return respuesta();
  });
});

test('sale con el nombre del gimnasio, y el código se lee sin abrirlo', async () => {
  await mandarCodigo(DATOS);
  const [{ url, headers, from, to, subject, text, html }] = pedidos;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(headers.authorization, 'Bearer re_prueba');
  assert.equal(from, '"Gimnasio Vértice" <fit@correo.com>');
  assert.deepEqual(to, ['ana@correo.com']);
  assert.equal(subject, 'Tu código es 123456');
  for (const cuerpo of [text, html]) {
    assert.match(cuerpo, /123456/);
    assert.match(cuerpo, /10 minutos/);
    assert.doesNotMatch(cuerpo, /Stage|Persistencia/);
  }
});

test('en stage se nota en el remitente, en el asunto y adentro', async () => {
  process.env.ETAPA = 'stage';
  await mandarCodigo(DATOS);
  const [{ from, subject, text, html }] = pedidos;
  assert.equal(from, '"Gimnasio Vértice (Stage)" <fit@correo.com>');
  assert.equal(subject, '[Stage] Tu código es 123456');
  assert.match(text, /Stage/);
  assert.match(html, /Stage/);
});

test('un nombre con símbolos no rompe el remitente ni se cuela como código en el correo', async () => {
  await mandarCodigo({ ...DATOS, firma: 'Fuerza "Sur" <b>& Cía' });
  const [{ from, html }] = pedidos;
  assert.equal(from, '"Fuerza Sur b& Cía" <fit@correo.com>');
  assert.match(html, /Fuerza &#34;Sur&#34; &#60;b&#62;&#38; Cía/);
});

test('si Resend lo rechaza, avisa el motivo sin decir a quién ni qué código', async () => {
  respuesta = () => Response.json({ name: 'daily_quota_exceeded', message: 'ana@correo.com 123456' }, { status: 429 });
  await assert.rejects(mandarCodigo(DATOS), { message: 'Resend no lo mandó: 429 daily_quota_exceeded' });
  respuesta = () => new Response('<html>', { status: 502 });
  await assert.rejects(mandarCodigo(DATOS), { message: 'Resend no lo mandó: 502 sin motivo' });
});

test('sin la clave, o con una opción que no existe, no manda nada', async () => {
  delete process.env.RESEND_API_KEY;
  await assert.rejects(mandarCodigo(DATOS), /Falta RESEND_API_KEY/);
  process.env.CORREO = 'otro';
  await assert.rejects(mandarCodigo(DATOS), /CORREO/);
  assert.equal(pedidos.length, 0);
});
