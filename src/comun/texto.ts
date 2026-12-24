/** Cuántas repeticiones se planificaron en una serie. */
export type Repeticiones = { min: number; max: number };

const enumerar = new Intl.ListFormat('es');

/** "1 serie", "4 series". Para palabras que hacen el plural con una s. */
export const contar = (cantidad: number, que: string) => `${cantidad} ${que}${cantidad === 1 ? '' : 's'}`;

/** "4 series de 8 a 10 repeticiones", o "3 series: 12, 10 y 8 repeticiones" si son distintas entre sí. */
export function describirSeries(series: Repeticiones[]): string {
  const cuantas = contar(series.length, 'serie');
  const planes = series.map(({ min, max }) => (min === max ? `${min}` : `${min} a ${max}`));
  if (new Set(planes).size > 1) return `${cuantas}: ${enumerar.format(planes)} repeticiones`;
  return `${cuantas} de ${planes[0]} ${planes[0] === '1' ? 'repetición' : 'repeticiones'}`;
}
