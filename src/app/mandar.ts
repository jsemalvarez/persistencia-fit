import type { DatosAviso } from '@/ui/Aviso';

/** Lo que puede fallar en cualquier pedido a la API. */
export const AVISOS_DE_SIEMPRE = {
  conexion: { titulo: 'No hay conexión', texto: 'Fijate si tenés internet y probá de nuevo.' },
  falla: { titulo: 'Algo falló de nuestro lado', texto: 'Probá de nuevo en un momento.' },
} satisfies Record<string, DatosAviso>;

export type Respuesta<T> = { datos: T } | { motivo: string };

/** Manda datos a la API. Si algo sale mal, devuelve el motivo que dio el servidor, o uno de los de siempre. */
export async function mandar<T>(ruta: string, cuerpo: object, metodo: 'POST' | 'PUT' | 'DELETE' = 'POST'): Promise<Respuesta<T>> {
  let respuesta;
  try {
    respuesta = await fetch(`/api/${ruta}`, {
      method: metodo,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    return { motivo: 'conexion' };
  }
  const datos = await respuesta.json().catch(() => null);
  return respuesta.ok && datos ? { datos } : { motivo: datos?.error ?? 'falla' };
}
