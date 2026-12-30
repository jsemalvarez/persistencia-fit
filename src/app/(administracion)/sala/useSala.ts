import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { Sala } from '@/comun/sala';

const CADA = 5_000;
const LIMITE = 10_000; // si tarda más, la da por perdida

/**
 * La sala, al día. Pregunta cada cinco segundos mientras la pantalla está a la vista, y enseguida al elegir a un socio, para traer su ficha.
 * Si no puede, deja lo último que supo y lo dice.
 * Con actualizar() pregunta ya, sin esperar. Si se sabe qué cambió, se lo puede pasar, y se ve antes de que llegue la respuesta.
 */
export function useSala(inicial: Sala, socio: string | null): { sala: Sala; alDia: boolean; actualizar: (cambiar?: (sala: Sala) => Sala) => void } {
  const router = useRouter();
  const [sala, setSala] = useState(inicial);
  const [alDia, setAlDia] = useState(true);
  const [vez, setVez] = useState(0); // cambia para preguntar de nuevo
  const actualizar = useCallback((cambiar?: (sala: Sala) => Sala) => {
    if (cambiar) setSala(cambiar);
    setVez((vez) => vez + 1);
  }, []);

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    let pedido: AbortController | undefined;

    function dejar() {
      clearTimeout(espera);
      pedido?.abort();
      pedido = undefined;
    }

    async function preguntar() {
      dejar(); // de a uno: si el anterior quedó colgado, su respuesta ya sería vieja
      if (document.hidden) return; // al volver, pregunta de nuevo
      const este = (pedido = new AbortController());
      const limite = setTimeout(() => este.abort(), LIMITE);
      const nueva = await pedir(socio, este.signal);
      clearTimeout(limite);
      if (este !== pedido) return; // ya salió otro, o se fue de la pantalla
      if (nueva === 'afuera') return router.refresh(); // se cerró su sesión: lo manda al ingreso
      if (nueva) setSala(nueva);
      setAlDia(nueva !== null);
      espera = setTimeout(preguntar, CADA);
    }

    preguntar(); // ya: si volvió para atrás, lo que se ve es de antes
    document.addEventListener('visibilitychange', preguntar);
    window.addEventListener('online', preguntar);
    return () => {
      document.removeEventListener('visibilitychange', preguntar);
      window.removeEventListener('online', preguntar);
      dejar();
    };
  }, [router, socio, vez]);

  return { sala, alDia, actualizar };
}

/** Pregunta una vez. Es null si no hubo respuesta o si algo falló. */
async function pedir(socio: string | null, signal: AbortSignal): Promise<Sala | 'afuera' | null> {
  try {
    const respuesta = await fetch(socio ? `/api/sala?socio=${encodeURIComponent(socio)}` : '/api/sala', { signal });
    if (respuesta.status === 401 || respuesta.status === 403) return 'afuera';
    return respuesta.ok ? await respuesta.json() : null;
  } catch {
    return null;
  }
}
