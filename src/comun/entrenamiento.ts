import { enteroHasta, numero, soloErrores, texto } from '@/comun/campos';
import { TOPES } from '@/comun/rutina';
import type { Repeticiones } from '@/comun/texto';

/** Una serie que el socio hizo de verdad. Sin peso es null. */
export type SerieHecha = { reps: number; peso: number | null };

/** Lo que planificó el instructor para una serie. */
export type SeriePorHacer = Repeticiones & { peso: number | null };

/**
 * Con qué arranca la serie que sigue, para que el socio corrija solo lo que cambió.
 * Las repeticiones son las del plan. El peso también, pero si las series son iguales entre sí y ya cambió el peso, sigue con el que usó.
 * Si el instructor no puso peso, va el de esa misma serie la última vez; si no, el de la serie anterior.
 */
export function proponerSerie(plan: SeriePorHacer[], hechas: SerieHecha[], ultima: SerieHecha[]): SerieHecha {
  const n = hechas.length;
  const { min, peso } = plan[Math.min(n, plan.length - 1)];
  const sonIguales = plan.every((serie) => serie.min === plan[0].min && serie.max === plan[0].max && serie.peso === plan[0].peso);
  if (sonIguales && n > 0) return { reps: min, peso: hechas[n - 1].peso };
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
  return { serie: { reps, peso: Math.round(peso * 100) / 100 || null } }; // la base guarda dos decimales, y cero es sin peso
}
