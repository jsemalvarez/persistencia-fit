import { type Cambios, describirDescanso, type SerieGuardada, type SerieHecha, type SeriePorHacer, TOPE_PASADO } from '@/comun/entrenamiento';
import type { Musculo } from '@/comun/musculos';
import { contar } from '@/comun/texto';

/** Alguien que está entrenando ahora. Las horas son las del servidor, en milisegundos. */
export type EnLaSala = {
  id: string; // el socio
  nombre: string;
  apellido: string;
  dia: string; // cuál de su rutina
  ejercicio: { id: string; nombre: string };
  series: number; // las que tiene ese ejercicio
  hechas: number; // y las que ya hizo
  completo: boolean; // ya hizo todo lo del día y le falta terminar
  inicio: number;
  ultima: number | null; // cuándo marcó la última serie, si ya hizo alguna
  descanso: number | null; // cuántos segundos dura el que está corriendo
  desde: number; // desde cuándo puede estar en la serie: cuando empezó, marcó la última o avisó que ya estaba
  alerta: Alerta | null;
  sinEntrada: boolean; // hoy no mostró su pase, y en este gimnasio hay dónde
};

/** Por qué conviene acercarse a alguien: es su primer día, o vuelve después de una semana o más. */
export type Alerta = {
  dias: number | null; // cuántos pasaron desde la última vez que vino, o ninguno si es su primer día
  hablo: string | null; // quién del equipo ya habló con esa persona
};

/** Con cuántos días sin venir conviene acercarse. */
export const DIAS_SIN_VENIR = 7;

/** "Primer día", o "Vuelve después de 20 días" */
export const describirAlerta = ({ dias }: Alerta) => (dias === null ? 'Primer día' : `Vuelve después de ${contar(dias, 'día')}`);

/** Si todavía nadie se le acercó. */
export const teNecesita = ({ alerta }: EnLaSala) => alerta !== null && alerta.hablo === null;

/** Lo que se suma al tocar a alguien: las series del ejercicio en el que está. */
export type Ficha = Cambios & {
  socio: string;
  sesion: string; // en qué entrenamiento
  ejercicio: string;
  series: SeriePorHacer[]; // las que le puso el instructor
  hechas: SerieGuardada[]; // las de hoy
  ultima: SerieHecha[]; // las de la última vez que lo hizo, o ninguna
  enSuRutina: { carga: boolean; ejercicio: boolean }; // qué se le puede cambiar ahí. Si hoy hace otro en su lugar, la carga no
};

/** Por cuáles se puede cambiar un ejercicio: los que más trabajan el mismo músculo y no están en ese día. */
export type Reemplazos = {
  musculo: Musculo;
  ejercicios: { id: string; nombre: string; tenia: boolean }[]; // primero el que tenía, si ya se lo cambiaron
};

/** Quiénes entrenan, por orden de llegada, y qué hora era en el servidor. Si se pide por alguien, también su ficha. */
export type Sala = { ahora: number; gente: EnLaSala[]; ficha: Ficha | null };

export type Estado = 'serie' | 'descansa' | 'pasado' | 'quieto' | 'completo';

/** "Descansa" y "0:50". Van separados porque en la ficha el tiempo es lo más grande. */
export type EnQueEsta = { estado: Estado; palabra: string; tiempo?: string };

/**
 * En qué está alguien, por lo que marcó en la app. "En serie" es una suposición: se sabe cuándo termina una, no cuándo empieza la otra.
 * Por eso, a los diez minutos sin novedades deja de suponer y dice hace cuánto fue lo último que hizo.
 */
export function enQueEsta({ completo, inicio, ultima, descanso, desde }: EnLaSala, ahora: number): EnQueEsta {
  if (completo) return { estado: 'completo', palabra: 'Hizo todo' };
  const segundos = (hora: number) => Math.max(0, Math.floor((ahora - hora) / 1000));
  if (ultima !== null && descanso !== null) {
    const queda = descanso - segundos(ultima);
    if (queda >= 0) return { estado: 'descansa', palabra: 'Descansa', tiempo: describirDescanso(queda) };
    if (queda >= -TOPE_PASADO) return { estado: 'pasado', palabra: 'Se pasó', tiempo: describirDescanso(-queda) };
  } else if (segundos(desde) <= TOPE_PASADO) {
    return { estado: 'serie', palabra: 'En serie' };
  }
  return { estado: 'quieto', palabra: ultima === null ? 'Empezó hace' : 'Última serie hace', tiempo: `${minutosDesde(ultima ?? inicio, ahora)} min` };
}

export const minutosDesde = (hora: number, ahora: number) => Math.max(0, Math.floor((ahora - hora) / 60_000));
