import { encode } from 'uqr';

const BORDE = 4; // en blanco y de este ancho, porque sin él las cámaras no lo encuentran

/** Un código QR como un solo trazo, y cuántos cuadraditos tiene de lado con el borde incluido. */
export function dibujarQr(texto: string) {
  const { data, size } = encode(texto, { ecc: 'M', border: BORDE });
  const trazo = data.flatMap((fila, y) =>
    Array.from(fila.map(Number).join('').matchAll(/1+/g), ({ index, 0: { length } }) => `M${index} ${y}h${length}v1h-${length}z`),
  );
  return { lado: size, trazo: trazo.join('') };
}
