import type { Cambios } from '@/comun/entrenamiento';

/** Cuántas repeticiones se planificaron en una serie. */
export type Repeticiones = { min: number; max: number };

const enumerar = new Intl.ListFormat('es');

/** "Bíceps y pecho" */
export const conMayuscula = (texto: string) => texto.slice(0, 1).toUpperCase() + texto.slice(1);

/** Lo que se escribió en un buscador, listo para probar contra cada uno: están todas las palabras, en cualquier orden, sin importar tildes ni mayúsculas. */
export function crearBusqueda(buscado: string): (donde: string) => boolean {
  const palabras = simplificar(buscado).split(/\s+/);
  return (donde) => {
    const texto = simplificar(donde);
    return palabras.every((palabra) => texto.includes(palabra));
  };
}

/** Para que "triceps" encuentre "Tríceps en polea". */
const simplificar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Un nombre adentro de una frase: "Seguir con sentadilla con barra". Si empieza con una sigla, queda igual. */
export const enUnaFrase = (nombre: string) => (/^\p{Lu}{2}/u.test(nombre) ? nombre : nombre.slice(0, 1).toLowerCase() + nombre.slice(1));

/** "1 serie", "4 series". Para palabras que hacen el plural con una s. */
export const contar = (cantidad: number, que: string) => `${cantidad} ${que}${cantidad === 1 ? '' : 's'}`;

/** "60 kg", o "40 kg, 42,5 kg y 45 kg" si cambia de una serie a otra. Sin peso no dice nada. */
export function describirPeso(series: { peso: number | null }[]): string {
  if (series.every(({ peso }) => peso === null)) return '';
  const pesos = series.map(({ peso }) => enKilos(peso));
  return new Set(pesos).size > 1 ? enumerar.format(pesos) : pesos[0];
}

/** "8 a 10", o "8" */
export const describirRango = ({ min, max }: Repeticiones) => (min === max ? `${min}` : `${min} a ${max}`);

/** Las de una sola serie: "De 8 a 10 repeticiones", o "12 repeticiones" */
export const describirRepeticiones = (serie: Repeticiones) =>
  serie.min === serie.max ? contarRepeticiones(serie.min) : `De ${describirRango(serie)} repeticiones`;

const contarRepeticiones = (cuantas: number) => `${cuantas} ${cuantas === 1 ? 'repetición' : 'repeticiones'}`;

/** Las que hizo, juntando las que siguen con el mismo peso: "60 kg × 10, 9 · 57,5 kg × 8". Sin peso, "12, 10 repeticiones". */
export function describirHechas(series: { reps: number; peso: number | null }[]): string {
  const tandas: { peso: number | null; reps: number[] }[] = [];
  for (const { reps, peso } of series) {
    const ultima = tandas.at(-1);
    if (ultima && ultima.peso === peso) ultima.reps.push(reps);
    else tandas.push({ peso, reps: [reps] });
  }
  if (tandas.length === 1 && tandas[0].peso === null) return series.length === 1 ? contarRepeticiones(series[0].reps) : `${tandas[0].reps.join(', ')} repeticiones`;
  return tandas.map(({ peso, reps }) => `${sinCortar(`${enKilos(peso)} × `)}${reps.join(', ')}`).join(' · ');
}

/** Con espacios que no cortan el renglón, para que el peso quede al lado de sus repeticiones. */
const sinCortar = (texto: string) => texto.replaceAll(' ', '\u00a0');

/** "Diego corrigió la serie 2", o "Diego corrigió las series 1 y 3". Si fue más de una persona, una frase por cada una. */
export function describirCorrecciones(series: { corrigio?: string | null }[]): string {
  const cuales = new Map<string, string[]>();
  series.forEach(({ corrigio }, i) => {
    if (corrigio) cuales.set(corrigio, [...(cuales.get(corrigio) ?? []), `${i + 1}`]);
  });
  return [...cuales].map(([quien, suyas]) => `${quien} corrigió ${suyas.length === 1 ? 'la serie' : 'las series'} ${enumerar.format(suyas)}`).join('. ');
}

/** "Diego lo puso en lugar de sentadilla con barra. Carla ajustó la carga". Si no le cambiaron nada, no dice nada. */
export const describirCambios = ({ cambio, ajusto }: Cambios) =>
  [cambio && `${cambio.quien} lo puso en lugar de ${enUnaFrase(cambio.enLugarDe)}`, ajusto && `${ajusto} ajustó la carga`].filter(Boolean).join('. ');

/** Lo que trabajó, en corto: "4s x 8r x 60kg". Si varió entre series, de menor a mayor: "3s x 8-12r x 110-130kg". Sin peso, "3s x 12r". */
export function abreviarHechas(series: { reps: number; peso: number | null }[]): string {
  const { reps, pesos, conPeso } = queHizo(series);
  return [`${series.length}s`, `${extremos(reps, '-')}r`, conPeso && `${extremos(pesos, '-')}kg`].filter(Boolean).join(' x ');
}

/** Lo mismo, para el lector de pantalla: "4 series de 8 a 10 repeticiones con 60 kilos". */
export function leerHechas(series: { reps: number; peso: number | null }[]): string {
  const { reps, pesos, conPeso } = queHizo(series);
  const cuantas = `${contar(series.length, 'serie')} de ${extremos(reps, ' a ')} ${Math.max(...reps) === 1 ? 'repetición' : 'repeticiones'}`;
  return conPeso ? `${cuantas} con ${extremos(pesos, ' a ')} ${Math.max(...pesos) === 1 ? 'kilo' : 'kilos'}` : cuantas;
}

/** Si alguna la hizo sin peso y otra no, la que no tiene cuenta como cero. */
function queHizo(series: { reps: number; peso: number | null }[]) {
  const pesos = series.map(({ peso }) => peso ?? 0);
  return { reps: series.map(({ reps }) => reps), pesos, conPeso: pesos.some((peso) => peso > 0) };
}

/** El menor y el mayor, o uno solo si son iguales. */
const extremos = (numeros: number[], union: string) =>
  [...new Set([Math.min(...numeros), Math.max(...numeros)])].map((numero) => numero.toLocaleString('es-AR')).join(union);

/** Los días que vino en la semana: "2 de 3 días". Si no tiene meta, o ya vino más de lo que marca, "4 de 3 días" no diría nada: van solos. */
export function contarDias(vino: number, meta: number | null): string {
  if (meta && vino <= meta) return `${vino} de ${meta} ${meta === 1 ? 'día' : 'días'}`;
  return vino === 1 ? '1 día' : `${vino} días`;
}

export const enKilos = (peso: number | null) => (peso === null ? 'sin peso' : `${peso.toLocaleString('es-AR')} kg`);

/** "4 series de 8 a 10 repeticiones", o "3 series: 12, 10 y 8 repeticiones" si son distintas entre sí. */
export function describirSeries(series: Repeticiones[]): string {
  const cuantas = contar(series.length, 'serie');
  const planes = series.map(describirRango);
  if (new Set(planes).size > 1) return `${cuantas}: ${enumerar.format(planes)} repeticiones`;
  return `${cuantas} de ${planes[0]} ${planes[0] === '1' ? 'repetición' : 'repeticiones'}`;
}
