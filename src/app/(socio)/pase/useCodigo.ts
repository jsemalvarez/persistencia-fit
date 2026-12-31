import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { traer } from '@/app/mandar';
import type { PaseALaVista } from '@/comun/pase';

const CADA = 2_000; // seguido, para que al leerlo el celular cambie enseguida
const REINTENTO = 3_000;

/**
 * El código que vale ahora: pregunta seguido, y al volver a mirar el celular. Si no llega y el que tenía ya venció, no hay código:
 * es mejor que mostrar uno que en la entrada no va a andar. Cuando se lo leen, vuelve al Inicio, que dice a qué hora entró.
 */
export function useCodigo(inicial: PaseALaVista) {
  const router = useRouter();
  const [codigo, setCodigo] = useState<string | null>(inicial.codigo);
  const [motivo, setMotivo] = useState('');

  useEffect(() => {
    let proxima = 0; // apenas abre pide uno: la página puede haber quedado guardada con uno viejo
    let vence = Date.now() + inicial.vence;
    let pidiendo = false;
    let sirve = true;

    async function mirar() {
      if (Date.now() >= vence) setCodigo(null);
      if (!sirve || document.hidden || pidiendo || Date.now() < proxima) return;
      pidiendo = true;
      const desde = Date.now();
      const respuesta = await traer<PaseALaVista>('pase');
      pidiendo = false;
      if (!sirve) return;
      if ('datos' in respuesta) {
        if (respuesta.datos.ingreso !== inicial.ingreso) {
          sirve = false;
          router.replace('/');
          return router.refresh(); // el Inicio de antes quedó viejo, también al volver para atrás
        }
        // No se sabe cuánto de la espera fue antes de que saliera del servidor. Al que vence se le descuenta toda, y el próximo se
        // pide contando desde ahora: si no, lo pediría un instante antes de que cambie y vendría el mismo.
        proxima = Date.now() + Math.min(respuesta.datos.cambia, CADA);
        vence = desde + respuesta.datos.vence;
        setCodigo(respuesta.datos.codigo);
        setMotivo('');
      } else {
        proxima = Date.now() + REINTENTO;
        setMotivo(respuesta.motivo);
        if (respuesta.motivo === 'sesion') router.refresh(); // lo manda al ingreso
      }
    }

    // Mira la hora seguido en vez de esperar a que venza: si el celular se durmió, al volver está bien.
    const reloj = setInterval(mirar, 250);
    document.addEventListener('visibilitychange', mirar);
    return () => {
      sirve = false;
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', mirar);
    };
  }, [router, inicial]);

  return { codigo, motivo };
}
