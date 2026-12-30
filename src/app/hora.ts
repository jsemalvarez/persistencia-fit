import { useSyncExternalStore } from 'react';

/** Cuánto adelanta el reloj de este aparato al del servidor. Cada dato tarda algo en llegar: el que menos tardó es el más exacto. */
let adelanto = Infinity;

/** Qué hora es en el servidor, en milisegundos. Sale de la que vino con los datos, así cuenta bien aunque este reloj esté corrido. */
export function horaDelServidor(recibida: number): number {
  adelanto = Math.min(adelanto, Date.now() - recibida);
  return Date.now() - adelanto;
}

/** Mira la hora seguido y no suma de a uno: si el aparato se durmió, al volver está bien. */
export const reloj = (avisar: () => void) => {
  const id = setInterval(avisar, 250);
  return () => clearInterval(id);
};

const alSegundo = (hora: number) => Math.floor(hora / 1000) * 1000;

/** La hora del servidor, que cambia una vez por segundo. Sirve para que varios relojes se muevan juntos. */
export const useHora = (recibida: number) =>
  useSyncExternalStore(
    reloj,
    () => alSegundo(horaDelServidor(recibida)),
    () => alSegundo(recibida),
  );
