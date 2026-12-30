import { enteroHasta, numero, soloErrores, texto } from '@/comun/campos';
import { TOPES } from '@/comun/rutina';
import type { Repeticiones } from '@/comun/texto';

/** Una serie que el socio hizo de verdad. Sin peso es null. */
export type SerieHecha = { reps: number; peso: number | null };

/** Una que ya está guardada, y quién del equipo la corrigió, si alguien lo hizo. */
export type SerieGuardada = SerieHecha & { id: string; corrigio: string | null };

/** Lo que planificó el instructor para una serie. */
export type SeriePorHacer = Repeticiones & { peso: number | null };

/** Lo que alguien del equipo le cambió a un ejercicio en este entrenamiento, y quién fue. */
export type Cambios = {
  cambio: { quien: string; enLugarDe: string } | null; // no es el que tenía: cuál era
  ajusto: string | null; // la carga
};

const sonIguales = (una: SeriePorHacer, otra: SeriePorHacer) => una.min === otra.min && una.max === otra.max && una.peso === otra.peso;

/** Si a todas las que le faltan les toca lo mismo. */
export const faltanIguales = (plan: SeriePorHacer[], hechas: SerieHecha[]) => plan.slice(hechas.length).every((serie, _, faltan) => sonIguales(serie, faltan[0]));

/**
 * Con qué arranca la serie que sigue, para que el socio corrija solo lo que cambió.
 * Las repeticiones son las del plan. El peso también, pero si le toca lo mismo que en la anterior, sigue con el que usó.
 * Si el instructor no puso peso, va el de esa misma serie la última vez; si no, el de la serie anterior.
 */
export function proponerSerie(plan: SeriePorHacer[], hechas: SerieHecha[], ultima: SerieHecha[]): SerieHecha {
  const n = hechas.length;
  const esta = plan[Math.min(n, plan.length - 1)];
  const { min, peso } = esta;
  if (n > 0 && sonIguales(esta, plan[Math.min(n, plan.length) - 1])) return { reps: min, peso: hechas[n - 1].peso };
  return { reps: min, peso: peso ?? ultima[n]?.peso ?? hechas.at(-1)?.peso ?? ultima.at(-1)?.peso ?? null };
}

/**
 * El descanso que está corriendo: el de la última serie que hizo. Las horas son las del servidor, en milisegundos.
 * Con las dos, el celular puede contar bien aunque su reloj esté corrido.
 */
export type Descanso = {
  ejercicio: string; // de qué serie es
  numero: number;
  dura: number; // en segundos, lo que puso el instructor
  desde: number;
  ahora: number;
};

/** Si se pasó más que esto, en segundos, ya no está descansando: se fue a otra cosa y no hay nada que contar. */
export const TOPE_PASADO = 600;

/** "1:30". Si se pasó, "+0:12". */
export function describirDescanso(queda: number): string {
  const segundos = Math.abs(queda);
  return `${queda < 0 ? '+' : ''}${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

export type ErroresDeSerie = Partial<Record<keyof SerieHecha, string>>;

/** De qué ejercicio y qué número de serie habla un pedido a la API. Lo que no es un número queda en cero, que no es ninguna. */
export function leerCual(datos: Record<string, unknown>): { ejercicio: string; numero: number } {
  const cual = Number(datos.numero);
  return { ejercicio: texto(datos.ejercicio), numero: enteroHasta(cual, TOPES.series) ? cual : 0 };
}

/** Las repeticiones y el peso de una serie, listos para guardar, o lo que hay que corregir. Sirve para la pantalla y para la API. */
export function leerSerie(datos: Record<string, unknown>): { serie: SerieHecha } | { errores: ErroresDeSerie } {
  const reps = numero(datos.reps);
  const peso = numero(datos.peso) ?? 0;
  const errores = soloErrores({
    reps: reps !== null && enteroHasta(reps, TOPES.reps) ? undefined : `Las repeticiones van de 1 a ${TOPES.reps}.`,
    peso: peso >= 0 && peso <= TOPES.peso ? undefined : `El peso va hasta ${TOPES.peso} kg.`,
  });
  if (reps === null || Object.keys(errores).length > 0) return { errores };
  return { serie: { reps, peso: redondear(peso) || null } }; // cero es sin peso
}

/** La carga que pone el instructor. Acá no puede ser cero: en la rutina, sin peso quiere decir que lo elige el socio. */
export function leerCarga(dato: unknown): { peso: number } | { error: string } {
  const peso = redondear(numero(dato) ?? 0);
  return peso > 0 && peso <= TOPES.peso ? { peso } : { error: `Poné cuántos kilos, hasta ${TOPES.peso}.` };
}

/** La base guarda dos decimales. */
const redondear = (peso: number) => Math.round(peso * 100) / 100;
