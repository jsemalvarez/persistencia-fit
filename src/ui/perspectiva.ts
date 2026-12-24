// Geometría del suelo en perspectiva: el horizonte está en y = 0 y el centro de la pantalla en x = 0.
export const ALTO = 244;
export const ANCHO = 2400;

const FILAS = 9;
const JUNTO_AL_HORIZONTE = 13; // separación entre líneas, en el horizonte
const ADELANTE = 78; // la misma separación, en el borde de abajo
const ALTO_DEL_MURO = 62;

const redondo = (n: number) => Math.round(n * 10) / 10;
const y = (fila: number) => ALTO * (fila / FILAS) ** 2;
const separacion = (fila: number) => JUNTO_AL_HORIZONTE + ((ADELANTE - JUNTO_AL_HORIZONTE) * y(fila)) / ALTO;

export function grilla(): string {
  const lados = Math.ceil(ANCHO / 2 / JUNTO_AL_HORIZONTE);
  let d = '';
  for (let i = -lados; i <= lados; i++) d += `M${i * JUNTO_AL_HORIZONTE} 0L${i * ADELANTE} ${ALTO}`;
  for (let fila = 1; fila <= FILAS; fila++) d += `M${-ANCHO / 2} ${redondo(y(fila))}H${ANCHO / 2}`;
  return d;
}

// Por dónde pasa la estela: [línea, fila]. Dobla siempre en ángulo recto y termina fuera de la pantalla.
const RECORRIDO: [number, number][] = [[2, 0], [2, 3], [-2, 3], [-2, 6], [3, 6], [3, 12]];

export function estela() {
  const puntos = RECORRIDO.map(([linea, fila]) => {
    const x = redondo(linea * separacion(fila));
    const pie = redondo(y(fila));
    const alto = ((ALTO_DEL_MURO * separacion(fila)) / ADELANTE) * Math.min(1, fila / 3);
    return { x, pie, filo: redondo(pie - alto), fila };
  });
  const muros = puntos.slice(1).map((b, i) => {
    const a = puntos[i];
    return {
      cara: `M${a.x} ${a.pie}L${b.x} ${b.pie}L${b.x} ${b.filo}L${a.x} ${a.filo}Z`,
      pie: `M${a.x} ${a.pie}L${b.x} ${b.pie}`,
      deFrente: a.fila === b.fila,
      grosor: redondo(0.8 + (1.4 * (a.fila + b.fila)) / (2 * FILAS)),
    };
  });
  const filo = 'M' + puntos.map((p) => `${p.x} ${p.filo}`).join('L');
  return { muros, filo };
}
