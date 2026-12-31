// Prueba el pase del socio: el código que cambia solo, el QR que lo lleva y la frase del día. No usa la base.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import leerQr from 'jsqr';

const { base } = await import('@/servidor/base');
const { FRASES, fraseDelDia } = await import('@/comun/pase');
const { leerPase, paseDelSocio } = await import('@/servidor/pase');
const { dibujarQr } = await import('@/ui/dibujarQr');

after(() => base.end());

const vertice = { id: '0b8f6a3e-5d0c-4a9e-9f43-1c2d3e4f5a6b', nombre: 'Vértice', zonaHoraria: 'America/Argentina/Buenos_Aires' };
const otro = { ...vertice, id: '7c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f' };
const ANA = '5e0f1a2b-3c4d-4e5f-a6b7-c8d9e0f1a2b3';
const AHORA = Date.parse('2026-12-30T18:05:10Z'); // a los diez segundos de un turno
const pase = (desfase = 0) => paseDelSocio(vertice, ANA, AHORA + desfase);

test('el pase dice de quién es, y en otro gimnasio no sirve', () => {
  assert.equal(leerPase(vertice, pase().codigo, AHORA), ANA);
  assert.equal(leerPase(otro, pase().codigo, AHORA), null);
});

test('cambia cada 30 segundos, y avisa cuánto falta', () => {
  assert.deepEqual({ ...pase(), codigo: '' }, { codigo: '', cambia: 20_000, vence: 50_000 });
  assert.equal(pase(19_999).codigo, pase().codigo);
  assert.notEqual(pase(20_000).codigo, pase().codigo);
  assert.equal(pase(20_000).cambia, 30_000);
});

test('una captura deja de servir: vale hasta que vence, ni un momento más', () => {
  const { codigo, vence } = pase();
  assert.equal(leerPase(vertice, codigo, AHORA + vence - 1), ANA);
  assert.equal(leerPase(vertice, codigo, AHORA + vence), null);
  assert.equal(leerPase(vertice, codigo, AHORA - 30_000), null); // tampoco uno de más adelante
});

test('si le cambian cualquier parte, no sirve', () => {
  const bueno = Buffer.from(pase().codigo, 'base64url');
  for (let i = 0; i < bueno.length; i += 1) {
    const tocado = Buffer.from(bueno);
    tocado[i] ^= 1;
    assert.equal(leerPase(vertice, tocado.toString('base64url'), AHORA), null, `el byte ${i}`);
  }
});

test('lo que no es un pase no lo lee, y no falla', () => {
  for (const cosa of ['', 'hola', 'https://example.com/menu', pase().codigo.slice(0, -4), `${pase().codigo}AAAA`, 'á'.repeat(40)]) {
    assert.equal(leerPase(vertice, cosa, AHORA), null, cosa);
  }
});

test('el código es corto, así el QR sale con cuadraditos grandes y se lee de lejos', () => {
  assert.equal(pase().codigo.length, 40);
  assert.equal(dibujarQr(pase().codigo).lado, 29 + 8); // el QR y su borde: con dos letras más ya sería más denso
});

test('una cámara lee del QR el mismo código', () => {
  const { lado, trazo } = dibujarQr(pase().codigo);
  const PUNTOS = 4; // por cuadradito
  const ancho = lado * PUNTOS;
  const imagen = new Uint8ClampedArray(ancho * ancho * 4).fill(255);
  for (const [, x, y, largo] of trazo.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let fila = y * PUNTOS; fila < (+y + 1) * PUNTOS; fila += 1) {
      for (let punto = x * PUNTOS; punto < (+x + +largo) * PUNTOS; punto += 1) imagen.fill(0, (fila * ancho + punto) * 4, (fila * ancho + punto) * 4 + 3);
    }
  }
  assert.equal(leerQr(imagen, ancho, ancho)?.data, pase().codigo);
});

test('la frase es una por día, y cambia a la medianoche del gimnasio', () => {
  const frase = (hora, zona = vertice.zonaHoraria) => fraseDelDia(new Date(hora), zona);
  assert.equal(frase('2026-12-30T03:00:00Z'), frase('2026-12-31T02:59:59Z')); // de 0:00 a 23:59 en Argentina
  assert.notEqual(frase('2026-12-31T02:59:59Z'), frase('2026-12-31T03:00:00Z'));
  assert.notEqual(frase('2026-12-30T18:00:00Z'), frase('2026-12-30T18:00:00Z', 'Pacific/Kiritimati')); // allá ya es mañana
});

test('las frases pasan todas antes de repetirse, y ninguna está dos veces', () => {
  const seguidas = FRASES.map((_, i) => fraseDelDia(new Date(AHORA + i * 86_400_000), vertice.zonaHoraria));
  assert.equal(new Set(seguidas).size, FRASES.length);
  assert.notEqual(FRASES.length % 7, 0); // si no, cada lunes sería siempre la misma
});
