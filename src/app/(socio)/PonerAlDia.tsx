'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { traer } from '@/app/mandar';

/**
 * Al volver a mirar la app trae la pantalla de nuevo: si quedó abierta desde ayer, diría que hoy ya entró.
 * Pregunta antes de pedirla, porque sin conexión Next la cargaría entera y no podría.
 */
export function PonerAlDia() {
  const router = useRouter();
  useEffect(() => {
    let sirve = true;

    async function mirar() {
      if (document.hidden) return;
      const respuesta = await traer('ingreso/sesion');
      if (sirve && ('datos' in respuesta || respuesta.motivo === 'sesion')) router.refresh();
    }

    document.addEventListener('visibilitychange', mirar);
    return () => {
      sirve = false;
      document.removeEventListener('visibilitychange', mirar);
    };
  }, [router]);
  return null;
}
