import { useSearchParams } from 'next/navigation';
import { useRef } from 'react';

export const rutaDeLaFicha = (socio: string) => `/sala?socio=${socio}`;

/**
 * A quién está mirando el instructor. Va en la dirección: así "atrás" vuelve a la lista, y al recargar sigue ahí.
 * Cambia en el momento, sin pedir la página de nuevo.
 */
export function useElegido() {
  const socio = useSearchParams().get('socio');
  const abrio = useRef(false); // desde esta lista: si llegó con la dirección, atrás no está la sala

  function elegir(id: string) {
    // En una tablet pasa de uno a otro sin cerrar. No se van sumando: "atrás" siempre es la lista.
    if (socio) return window.history.replaceState(null, '', rutaDeLaFicha(id));
    abrio.current = true;
    window.history.pushState(null, '', rutaDeLaFicha(id));
  }

  function volver() {
    if (abrio.current) window.history.back();
    else window.history.replaceState(null, '', '/sala');
    abrio.current = false;
  }

  return { socio, elegir, volver };
}
