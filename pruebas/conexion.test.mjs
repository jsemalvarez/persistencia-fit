// Prueba cómo se llega a la base. No se conecta a ninguna.
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import { test } from 'node:test';
import { conexion, esLocal } from '../src/servidor/conexion.mjs';

const LOCAL = 'postgres://persistencia_app:x@127.0.0.1:5440/persistencia_fit';
const AFUERA = 'postgres://persistencia_app.abcd:x@aws-0-sa-east-1.pooler.supabase.com:6543/postgres';

test('en esta máquina va sin cifrar', () => {
  assert.equal(esLocal(LOCAL), true);
  assert.deepEqual(conexion(LOCAL), { connectionString: LOCAL, ssl: undefined });
});

test('una dirección que solo se parece a la de esta máquina es de afuera', () => {
  assert.equal(esLocal('postgres://localhost:x@malo.com/base'), false);
  assert.equal(esLocal('postgres://a:x@localhost.malo.com/base'), false);
});

test('afuera va cifrada, y solo acepta a Supabase', () => {
  const { ssl } = conexion(AFUERA);
  assert.deepEqual(Object.keys(ssl), ['ca']); // sin rejectUnauthorized, que lo dejaría pasar igual
  const certificado = new X509Certificate(ssl.ca);
  assert.match(certificado.subject, /Supabase Root 2021 CA/);
  assert.equal(certificado.fingerprint256, '80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA');
});

test('al certificado le quedan más de seis meses', () => {
  const { validTo } = new X509Certificate(conexion(AFUERA).ssl.ca);
  assert.ok(Date.parse(validTo) - Date.now() > 180 * 86_400_000, `Vence el ${validTo}: hay que bajar el nuevo del panel de Supabase.`);
});
