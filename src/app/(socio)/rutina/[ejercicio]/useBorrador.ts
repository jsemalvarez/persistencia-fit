import { useSyncExternalStore } from 'react';

/** El peso y las repeticiones, como están escritos en los campos. */
export type Escrito = { peso: string; reps: string };

// Lo que corrigió de la serie que todavía no marcó. Queda en el celular: si se cierra la app mientras descansa, no lo pone de nuevo.
// Hay uno solo, el de la última serie que tocó.
const LUGAR = 'serie-sin-marcar';

let borrador: string | null | undefined; // sin leer todavía
const pantallas = new Set<() => void>();

function leer() {
  if (borrador === undefined) {
    try {
      borrador = localStorage.getItem(LUGAR);
    } catch {
      borrador = null; // el navegador no deja guardar nada: vale mientras la app esté abierta
    }
  }
  return borrador;
}

function guardar(nuevo: string) {
  borrador = nuevo;
  try {
    localStorage.setItem(LUGAR, nuevo);
  } catch {}
  for (const avisar of pantallas) avisar();
}

const mirar = (avisar: () => void) => {
  pantallas.add(avisar);
  return () => pantallas.delete(avisar);
};

/** Lo que hay escrito para esa serie: lo que corrigió, o lo propuesto si no tocó nada. Otra serie, o la misma otro día, no lo ve. */
export function useBorrador(sesion: string, ejercicio: string, numero: number, propuesto: Escrito) {
  const deCual = (numero: number) => [sesion, ejercicio, numero].join(' ');
  const [cual, peso, reps] = partes(useSyncExternalStore(mirar, leer, () => null));
  const escrito = cual === deCual(numero) ? { peso, reps } : propuesto;
  const escribir = (nuevo: Escrito, enCual = numero) => guardar(JSON.stringify([deCual(enCual), nuevo.peso, nuevo.reps]));
  return [escrito, escribir] as const;
}

/** Lo guardado podría ser de una versión vieja de la app, o estar roto. */
function partes(texto: string | null): string[] {
  try {
    const leido: unknown = JSON.parse(texto ?? '');
    if (Array.isArray(leido) && leido.length === 3 && leido.every((parte) => typeof parte === 'string')) return leido;
  } catch {}
  return [];
}
