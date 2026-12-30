import { useSyncExternalStore } from 'react';
import type { Escrito } from '@/app/PesoYReps';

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

/** Lo que hay escrito en la pantalla de una serie: lo que corrigió, o lo propuesto si no tocó nada. */
export function useBorrador(serie: string, propuesto: Escrito) {
  const [cual, peso, reps] = partes(useSyncExternalStore(mirar, leer, () => null));
  const escribir = (nuevo: Escrito, enCual = serie) => guardar(JSON.stringify([enCual, nuevo.peso, nuevo.reps]));
  return [cual === serie ? { peso, reps } : propuesto, escribir] as const;
}

/** Lo guardado podría ser de una versión vieja de la app, o estar roto. */
function partes(texto: string | null): string[] {
  try {
    const leido: unknown = JSON.parse(texto ?? '');
    if (Array.isArray(leido) && leido.length === 3 && leido.every((parte) => typeof parte === 'string')) return leido;
  } catch {}
  return [];
}
