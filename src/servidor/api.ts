import { entradaDelPedido } from '@/servidor/entrada';
import { esDeLaPlataforma, type Gimnasio, gimnasioDelPedido } from '@/servidor/gimnasio';
import { personaDeLaSesion } from '@/servidor/ingreso';
import { type Persona, type Puerta, PUERTA_DE_LA_PLATAFORMA, puertaDelGimnasio } from '@/servidor/puertas';

/** Respuesta de la API. Nunca se guarda en memoria: siempre depende de quién pregunta. */
export function responder(datos: object, estado = 200, cookies: string[] = []) {
  const cabeceras = new Headers({ 'cache-control': 'no-store' });
  for (const cookie of cookies) cabeceras.append('set-cookie', cookie);
  return Response.json(datos, { status: estado, headers: cabeceras });
}

/**
 * Lo común a todos los pedidos: que no vengan de otra página, y que sean de la plataforma o de un gimnasio que existe.
 * El contexto es el que da Next, con las partes variables de la ruta.
 */
export function conPuerta<C>(atender: (pedido: Request, puerta: Puerta, contexto: C) => Promise<Response>) {
  return async (pedido: Request, contexto: C) => {
    const origen = pedido.headers.get('origin');
    if (origen && URL.parse(origen)?.host !== pedido.headers.get('host')) return responder({ error: 'origen' }, 403);
    if (esDeLaPlataforma(pedido.headers)) return atender(pedido, PUERTA_DE_LA_PLATAFORMA, contexto);
    const gimnasio = await gimnasioDelPedido(pedido.headers);
    return gimnasio ? atender(pedido, puertaDelGimnasio(gimnasio), contexto) : responder({ error: 'gimnasio' }, 404);
  };
}

/** Para lo que puede hacer solo un super admin que ya entró. En la dirección de un gimnasio no existe. */
export const conSuperAdmin = (atender: (pedido: Request, superAdmin: Persona) => Promise<Response>) =>
  conPuerta(async (pedido, puerta) => {
    if (puerta !== PUERTA_DE_LA_PLATAFORMA) return responder({ error: 'direccion' }, 404);
    const superAdmin = await personaDeLaSesion(puerta, pedido.headers);
    return superAdmin ? atender(pedido, superAdmin) : responder({ error: 'sesion' }, 401);
  });

/** Para alguien que ya entró a un gimnasio, y solo en el suyo. */
const conPersona = <C>(atender: (pedido: Request, quien: { gimnasio: Gimnasio; persona: Persona }, contexto: C) => Promise<Response>) =>
  conPuerta<C>(async (pedido, puerta, contexto) => {
    if (!puerta.gimnasio) return responder({ error: 'direccion' }, 404);
    const persona = await personaDeLaSesion(puerta, pedido.headers);
    return persona ? atender(pedido, { gimnasio: puerta.gimnasio, persona }, contexto) : responder({ error: 'sesion' }, 401);
  });

/** Para lo que puede hacer el equipo de un gimnasio: un admin o un instructor. */
export const conEquipo = <C>(atender: (pedido: Request, quien: { gimnasio: Gimnasio; persona: Persona }, contexto: C) => Promise<Response>) =>
  conPersona<C>(async (pedido, quien, contexto) =>
    quien.persona.rol === 'socio' ? responder({ error: 'permiso' }, 403) : atender(pedido, quien, contexto),
  );

/** Para lo que hace un socio con lo suyo. */
export const conSocio = <C>(atender: (pedido: Request, quien: { gimnasio: Gimnasio; socio: Persona }, contexto: C) => Promise<Response>) =>
  conPersona<C>(async (pedido, { gimnasio, persona }, contexto) =>
    persona.rol === 'socio' ? atender(pedido, { gimnasio, socio: persona }, contexto) : responder({ error: 'permiso' }, 403),
  );

/** Para lo que puede hacer solo un admin del gimnasio. */
export const conAdmin = <C>(atender: (pedido: Request, quien: { gimnasio: Gimnasio; admin: Persona }, contexto: C) => Promise<Response>) =>
  conEquipo<C>(async (pedido, { gimnasio, persona }, contexto) =>
    persona.rol === 'admin' ? atender(pedido, { gimnasio, admin: persona }, contexto) : responder({ error: 'permiso' }, 403),
  );

/** Para lo que hace el equipo que lee los pases en la puerta. No es una persona: que alguien haya entrado ahí con su correo no alcanza. */
export const conEntrada = (atender: (pedido: Request, quien: { gimnasio: Gimnasio; entrada: { id: string; cookie: string } }) => Promise<Response>) =>
  conPuerta(async (pedido, { gimnasio }) => {
    if (!gimnasio) return responder({ error: 'direccion' }, 404);
    const entrada = await entradaDelPedido(gimnasio, pedido.headers);
    return entrada ? atender(pedido, { gimnasio, entrada }) : responder({ error: 'sesion' }, 401);
  });

/** Lo que se mandó, sin revisar: puede faltar o ser cualquier cosa. */
export const leerDatos = async (pedido: Request) => Object(await pedido.json().catch(() => null)) as Record<string, unknown>;

/** Lee los textos que se esperan. Lo que falta o no es texto queda vacío. */
export async function leerTextos<T extends string>(pedido: Request, ...nombres: T[]) {
  const datos = await leerDatos(pedido);
  const de = (nombre: T) => datos[nombre];
  return Object.fromEntries(
    nombres.map((nombre) => [nombre, typeof de(nombre) === 'string' ? de(nombre) : '']),
  ) as Record<T, string>;
}

/** Desde dónde se conecta. Vercel pone acá la dirección real y descarta la que mande el navegador. En otro servidor hay que revisarlo. */
export const conexionDe = (pedido: Request) =>
  pedido.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'desconocida';
