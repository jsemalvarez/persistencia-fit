import type { DatosAviso } from '@/ui/Aviso';

/** Lo que puede fallar en cualquier pedido a la API. */
export const AVISOS_DE_SIEMPRE = {
  conexion: { titulo: 'No hay conexión', texto: 'Fijate si tenés internet y probá de nuevo.' },
  falla: { titulo: 'Algo falló de nuestro lado', texto: 'Probá de nuevo en un momento.' },
} satisfies Record<string, DatosAviso>;

/** El detalle viene solo con algunos motivos: es lo que hace falta para explicarlos. */
export type Respuesta<T> = { datos: T } | { motivo: string; detalle?: unknown };

/** Manda datos a la API. Si algo sale mal, devuelve el motivo que dio el servidor, o uno de los de siempre. */
export const mandar = <T>(ruta: string, cuerpo: object, metodo: 'POST' | 'PUT' | 'DELETE' = 'POST') =>
  pedir<T>(ruta, { method: metodo, headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });

/** Lo mismo, para lo que solo pregunta. */
export const traer = <T>(ruta: string) => pedir<T>(ruta);

async function pedir<T>(ruta: string, opciones?: RequestInit): Promise<Respuesta<T>> {
  let respuesta;
  try {
    respuesta = await fetch(`/api/${ruta}`, opciones);
  } catch {
    return { motivo: 'conexion' };
  }
  const datos = await respuesta.json().catch(() => null);
  return respuesta.ok && datos ? { datos } : { motivo: datos?.error ?? 'falla', detalle: datos?.detalle };
}
