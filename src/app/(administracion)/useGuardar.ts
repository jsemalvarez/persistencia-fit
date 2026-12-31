import { type MouseEvent, useState } from 'react';
import { AVISOS_DE_SIEMPRE, mandar } from '@/app/mandar';
import type { DatosAviso } from '@/ui/Aviso';

/** Guarda lo de una hoja y la cierra. Si algo sale mal queda abierta, con lo que se escribió, y lo explica. */
export function useGuardar(ruta: string, avisos: Record<string, DatosAviso>, metodo: 'PUT' | 'DELETE' = 'PUT') {
  const [esperando, setEsperando] = useState(false);
  const [motivo, setMotivo] = useState('');

  /** Sin datos no hay nada que guardar: la cierra. */
  async function guardar({ currentTarget }: MouseEvent, datos: object | null, alSalirBien: () => void) {
    const hoja = currentTarget.closest('dialog'); // si se cierra así, el foco vuelve a lo que se tocó para abrirla
    if (datos) {
      setEsperando(true);
      setMotivo('');
      const respuesta = await mandar(ruta, datos, metodo);
      setEsperando(false);
      if ('motivo' in respuesta) return setMotivo(respuesta.motivo);
      alSalirBien();
    }
    hoja?.close();
  }

  const todos: Record<string, DatosAviso> = { ...AVISOS_DE_SIEMPRE, ...avisos };
  return { esperando, guardar, motivo, aviso: motivo ? (todos[motivo] ?? AVISOS_DE_SIEMPRE.falla) : null };
}
