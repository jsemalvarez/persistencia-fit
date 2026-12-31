import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { AVISOS_DE_SIEMPRE, mandar } from '@/app/mandar';
import type { DatosAviso } from '@/ui/Aviso';

const CAMBIO = { titulo: 'Tu instructor cambió la rutina', texto: 'Ya la ves como quedó. Fijate y tocá de nuevo.' };
const AVISOS: Record<string, DatosAviso> = {
  ...AVISOS_DE_SIEMPRE,
  cerrado: { titulo: 'Este entrenamiento ya se cerró', texto: 'Lo que hiciste quedó guardado. Volvé a tu rutina para empezar otro.' },
  ejercicio: CAMBIO,
  no_existe: CAMBIO,
  otra_serie: { titulo: 'Esa serie ya estaba marcada', texto: 'Volvé a la lista para ver por dónde vas.' },
};

/** La lista cambió, o se cerró su sesión y hay que mandarlo al ingreso. */
const PONER_AL_DIA = ['ejercicio', 'no_existe', 'sesion'];

/** No es una falla: lo pregunta la pantalla. */
const SIN_ENTRADA = 'sin_entrada';

/** Los pedidos de un entrenamiento. Mientras espera no se puede tocar de nuevo, y si algo sale mal lo explica. */
export function usePedido() {
  const router = useRouter();
  const [esperando, esperar] = useTransition();
  const [motivo, setMotivo] = useState('');

  function pedir<T>(ruta: string, cuerpo: object, alSalirBien: (datos: T) => void, metodo?: 'DELETE') {
    esperar(async () => {
      const respuesta = await mandar<T>(`entrenamiento${ruta}`, cuerpo, metodo);
      esperar(() => {
        const salioMal = 'motivo' in respuesta;
        setMotivo(salioMal ? respuesta.motivo : '');
        if (!salioMal) alSalirBien(respuesta.datos);
        // Lo que ya estaba a la vista quedó viejo, también lo que se ve al volver para atrás. En las otras fallas no se mueve nada.
        if (!salioMal || PONER_AL_DIA.includes(respuesta.motivo)) router.refresh();
      });
    });
  }

  /** Cierra el entrenamiento y muestra lo que hizo. Si no hizo nada, se queda donde está. */
  const terminar = () => pedir<{ id: string | null }>('/terminar', {}, ({ id }) => id && router.push(`/rutina/resumen/${id}`));

  return {
    esperando,
    pedir,
    terminar,
    aviso: motivo && motivo !== SIN_ENTRADA ? (AVISOS[motivo] ?? AVISOS.falla) : null,
    sinEntrada: motivo === SIN_ENTRADA,
    olvidar: () => setMotivo(''),
  };
}
