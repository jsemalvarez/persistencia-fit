import { useEffect } from 'react';

/** Mientras haya algo sin guardar, pregunta antes de recargar, cerrar o tocar un enlace que saca de la pantalla. */
export function useAvisoAlSalir(sinGuardar: boolean, pregunta: string) {
  useEffect(() => {
    if (!sinGuardar) return;
    const alCerrar = (evento: BeforeUnloadEvent) => evento.preventDefault();
    const alTocar = (evento: MouseEvent) => {
      if (!(evento.target as Element).closest?.('a[href]') || window.confirm(pregunta)) return;
      evento.preventDefault();
      evento.stopPropagation();
    };
    window.addEventListener('beforeunload', alCerrar);
    document.addEventListener('click', alTocar, true); // antes que el enlace
    return () => {
      window.removeEventListener('beforeunload', alCerrar);
      document.removeEventListener('click', alTocar, true);
    };
  }, [sinGuardar, pregunta]);
}
