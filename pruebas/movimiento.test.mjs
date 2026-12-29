// Prueba la figura que hace el ejercicio: que en ningún momento se desarme ni pegue un salto.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avanzar, MOVIMIENTOS } from '@/ui/movimiento/movimientos';

const PASOS = 100;
const distancia = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);

for (const [nombre, movimiento] of Object.entries(MOVIMIENTOS)) {
  const { postura, ritmo, pies, detras, delante } = movimiento;
  const posturas = Array.from({ length: PASOS + 1 }, (_, i) => postura(i / PASOS));

  test(`${nombre}: cada parte del cuerpo y del equipo tiene su lugar en todo momento`, () => {
    const partes = [...pies, 'pierna', 'muslo', 'gluteo', 'torso', 'cuello', 'cabeza', 'brazo', 'antebrazo', 'puno', ...[...detras, ...delante].map(({ parte }) => parte)];
    for (const actual of posturas) {
      for (const parte of partes) assert.ok(actual[parte]?.flat().every(Number.isFinite), parte);
    }
  });

  test(`${nombre}: los huesos no se estiran`, () => {
    const largos = ({ pierna, muslo, torso, brazo, antebrazo, puno }) => [
      distancia(pierna[0], muslo[0]),
      distancia(muslo[0], torso[0]),
      distancia(torso[0], brazo[0]),
      distancia(brazo[0], antebrazo[0]),
      distancia(antebrazo[0], puno[0]),
    ];
    const alArrancar = largos(posturas[0]);
    for (const actual of posturas) {
      largos(actual).forEach((largo, i) => assert.ok(Math.abs(largo - alArrancar[i]) < 0.01, `hueso ${i}: ${largo} en vez de ${alArrancar[i]}`));
    }
  });

  test(`${nombre}: se mueve sin saltos`, () => {
    posturas.slice(1).forEach((actual, i) => {
      for (const [parte, [lugar, grados]] of Object.entries(actual)) {
        const [antes, gradosAntes] = posturas[i][parte];
        assert.ok(distancia(lugar, antes) < 5 && Math.abs(grados - gradosAntes) < 5, `${parte} en el paso ${i + 1}`);
      }
    });
  });

  test(`${nombre}: la repetición empieza y termina en el mismo lugar`, () => {
    const [ir, frenar] = ritmo;
    assert.equal(avanzar(0, ritmo), 0);
    assert.equal(avanzar(1, ritmo), 0);
    assert.equal(avanzar(0.1 + ir + frenar / 2, ritmo), 1);
  });
}

test('en la sentadilla y el peso muerto la barra queda sobre el pie', () => {
  for (const nombre of ['sentadilla', 'peso-muerto-rumano']) {
    for (let i = 0; i <= PASOS; i++) {
      const [[x]] = MOVIMIENTOS[nombre].postura(i / PASOS).barra;
      assert.ok(x > -17 && x < 45, `${nombre}: ${x}`); // del talón a la punta
    }
  }
});
