// La geometría de los discos, en un dibujo de 260 por 260.
const RADIO = 108;

/** El pedazo de círculo entre dos ángulos, desde arriba y como las agujas del reloj. */
export function arco(desde: number, hasta: number): string {
  if (hasta <= desde) return '';
  const punto = (grados: number) => {
    const angulo = ((grados - 90) * Math.PI) / 180;
    return `${(130 + RADIO * Math.cos(angulo)).toFixed(2)} ${(130 + RADIO * Math.sin(angulo)).toFixed(2)}`;
  };
  // Un arco que termina donde empezó no se dibuja: la vuelta entera se queda apenas corta.
  return `M${punto(desde)}A${RADIO} ${RADIO} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${punto(Math.min(hasta, desde + 359.9))}`;
}

/** Un tramo por cada serie. La separación entre uno y otro va en grados, y se achica sola si son muchas. */
export function tramos(series: number, separacion = 10): string[] {
  const tramo = 360 / series;
  const hueco = Math.min(separacion, tramo * 0.3);
  return Array.from({ length: series }, (_, i) => arco(i * tramo + hueco / 2, (i + 1) * tramo - hueco / 2));
}
