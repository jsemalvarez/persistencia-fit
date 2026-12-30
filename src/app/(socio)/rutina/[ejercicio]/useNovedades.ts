import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { traer } from '@/app/mandar';

const CADA = 10_000;

/**
 * Si el instructor le cambia algo de este ejercicio, lo trae sin que toque nada: cada diez segundos, y al volver a mirar el celular.
 * Pregunta antes de pedir la página, porque sin conexión Next la cargaría entera y no podría.
 */
export function useNovedades(ejercicio: string, version: string) {
  const router = useRouter();
  useEffect(() => {
    let sirve = true; // si marcó una serie mientras tanto, esta respuesta ya es vieja

    async function preguntar() {
      if (document.hidden) return;
      const respuesta = await traer<{ version: string | null }>(`entrenamiento/${ejercicio}`);
      if (sirve && 'datos' in respuesta && respuesta.datos.version !== version) router.refresh();
    }

    const reloj = setInterval(preguntar, CADA);
    document.addEventListener('visibilitychange', preguntar);
    return () => {
      sirve = false;
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', preguntar);
    };
  }, [router, ejercicio, version]);
}
