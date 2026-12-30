import { nombrarDia } from '@/comun/musculos';
import { type ErroresDeRutina, TOPES } from '@/comun/rutina';
import type { RutinaCargada } from '@/servidor/armar-rutina';
import type { EjercicioDelCatalogo } from '@/servidor/ejercicios';

// La rutina mientras se escribe. Los números van como texto, y recién al guardar se leen con leerRutina.

export type SerieEscrita = { repsMin: string; repsMax: string; peso: string };
export type EjercicioEscrito = SerieEscrita & {
  ejercicio: string; // su id: en un mismo día no se repite
  series: string;
  distintas: SerieEscrita[] | null; // si las series se escriben una por una. Mientras tanto, lo de afuera no cuenta
  descanso: string;
  nota: string | null; // null: no la abrió
};
export type DiaEscrito = {
  nombre: string | null; // null: no lo escribió, y se arma solo con los músculos que trabaja
  ejercicios: EjercicioEscrito[];
};

/** Están siempre los siete, y se usan los primeros: así, si baja la cantidad y se arrepiente, no perdió lo que había cargado. */
export const DIAS_VACIOS: DiaEscrito[] = Array.from({ length: TOPES.dias }, () => ({ nombre: null, ejercicios: [] }));

/** Los ejercicios que eligió para un día, con todos sus datos. */
export const ejerciciosDelDia = ({ ejercicios }: DiaEscrito, catalogo: EjercicioDelCatalogo[]) =>
  ejercicios.map(({ ejercicio }) => catalogo.find(({ id }) => id === ejercicio)!);

export const nombreDelDia = (dia: DiaEscrito, catalogo: EjercicioDelCatalogo[]) =>
  dia.nombre ?? nombrarDia(ejerciciosDelDia(dia, catalogo).map(({ principal }) => principal));

/** Una rutina que ya está cargada, como si se acabara de escribir. */
export function escribirDias(dias: RutinaCargada['dias']): DiaEscrito[] {
  const escritos = dias.map(({ nombre, ejercicios }) => ({
    nombre: nombre === nombrarDia(ejercicios.map(({ principal }) => principal)) ? null : nombre, // si se había armado solo, sigue igual
    ejercicios: ejercicios.map(({ id, series, descanso, nota }) => {
      const distintas = series.map(({ min, max, peso }) => ({ repsMin: escribir(min), repsMax: max === min ? '' : escribir(max), peso: escribir(peso) }));
      const escrito = { ejercicio: id, series: '', repsMin: '', repsMax: '', peso: '', distintas, descanso: escribir(descanso), nota };
      return new Set(distintas.map((serie) => JSON.stringify(serie))).size > 1 ? escrito : juntarSeries(escrito);
    }),
  }));
  return DIAS_VACIOS.map((vacio, d) => escritos[d] ?? vacio);
}

const escribir = (numero: number | null) => (numero === null ? '' : `${numero}`.replace('.', ','));

export const cambiarDia = (dias: DiaEscrito[], d: number, cambios: Partial<DiaEscrito>) =>
  dias.map((dia, i) => (i === d ? { ...dia, ...cambios } : dia));

export const cambiarEjercicio = (dias: DiaEscrito[], d: number, e: number, cambios: Partial<EjercicioEscrito>) =>
  cambiarDia(dias, d, { ejercicios: dias[d].ejercicios.map((ejercicio, i) => (i === e ? { ...ejercicio, ...cambios } : ejercicio)) });

/** Suma ejercicios al final del día, con las series, las repeticiones y el descanso del que está antes, que suelen ser los mismos. */
export function agregarEjercicios(dias: DiaEscrito[], d: number, ids: string[]) {
  const anterior = dias.slice(0, d + 1).flatMap(({ ejercicios }) => ejercicios).at(-1);
  const { series = '', repsMin = '', repsMax = '', descanso = '' } = anterior ? juntarSeries(anterior) : {};
  const nuevos = ids.map((ejercicio) => ({ ejercicio, series, repsMin, repsMax, descanso, peso: '', distintas: null, nota: null }));
  return cambiarDia(dias, d, { ejercicios: [...dias[d].ejercicios, ...nuevos] });
}

/** Lo sube o lo baja un lugar. */
export function moverEjercicio(dias: DiaEscrito[], d: number, e: number, a: -1 | 1) {
  const ejercicios = [...dias[d].ejercicios];
  [ejercicios[e], ejercicios[e + a]] = [ejercicios[e + a], ejercicios[e]];
  return cambiarDia(dias, d, { ejercicios });
}

export const sacarEjercicio = (dias: DiaEscrito[], d: number, e: number) =>
  cambiarDia(dias, d, { ejercicios: dias[d].ejercicios.filter((_, i) => i !== e) });

/** Para escribir las series una por una. Arrancan todas con lo que ya estaba escrito, y son tres si todavía no dijo cuántas. */
export function separarSeries({ series, repsMin, repsMax, peso }: EjercicioEscrito): SerieEscrita[] {
  const cuantas = Number(series);
  const valen = Number.isInteger(cuantas) && cuantas > 1 && cuantas <= TOPES.series;
  return Array.from({ length: valen ? cuantas : 3 }, () => ({ repsMin, repsMax, peso }));
}

/** Al revés: vuelven a ser todas iguales, como la primera. Si no eran distintas, queda como está. */
export const juntarSeries = (escrito: EjercicioEscrito): EjercicioEscrito =>
  escrito.distintas ? { ...escrito, ...escrito.distintas[0], series: `${escrito.distintas.length}`, distintas: null } : escrito;

/** Deja de marcar esos campos. Si el lugar es un día entero ("0"), todos los suyos. */
export const sinErrores = (errores: ErroresDeRutina, lugares: string[]): ErroresDeRutina =>
  Object.fromEntries(Object.entries(errores).filter(([donde]) => !lugares.some((lugar) => donde === lugar || donde.startsWith(`${lugar}.`))));
