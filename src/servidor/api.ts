import { gimnasioDelPedido, type Gimnasio } from '@/servidor/gimnasio';

/** Respuesta de la API. Nunca se guarda en memoria: siempre depende de quién pregunta. */
export function responder(datos: object, estado = 200, cookies: string[] = []) {
  const cabeceras = new Headers({ 'cache-control': 'no-store' });
  for (const cookie of cookies) cabeceras.append('set-cookie', cookie);
  return Response.json(datos, { status: estado, headers: cabeceras });
}

/** Lo común a todos los pedidos: que no vengan de otra página y que sean de un gimnasio que existe. */
export function conGimnasio(atender: (pedido: Request, gimnasio: Gimnasio) => Promise<Response>) {
  return async (pedido: Request) => {
    const origen = pedido.headers.get('origin');
    if (origen && URL.parse(origen)?.host !== pedido.headers.get('host')) return responder({ error: 'origen' }, 403);
    const gimnasio = await gimnasioDelPedido(pedido.headers);
    return gimnasio ? atender(pedido, gimnasio) : responder({ error: 'gimnasio' }, 404);
  };
}

/** Lee los textos que se esperan. Lo que falta o no es texto queda vacío. */
export async function leerTextos<T extends string>(pedido: Request, ...nombres: T[]) {
  const datos: unknown = await pedido.json().catch(() => null);
  const de = (nombre: T) => (datos as Record<T, unknown> | null)?.[nombre];
  return Object.fromEntries(
    nombres.map((nombre) => [nombre, typeof de(nombre) === 'string' ? de(nombre) : '']),
  ) as Record<T, string>;
}

/** Desde dónde se conecta. Al publicar hay que revisar que el servidor agregue la dirección real al final. */
export const conexionDe = (pedido: Request) =>
  pedido.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'desconocida';
