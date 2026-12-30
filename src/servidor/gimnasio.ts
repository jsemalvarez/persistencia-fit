import { base } from '@/servidor/base';
import { delEntorno } from '@/servidor/entorno';

export type Gimnasio = { id: string; nombre: string; zonaHoraria: string };

const PLATAFORMA = 'admin'; // la base no deja que un gimnasio use esta dirección

/**
 * De qué gimnasio es un pedido. Este archivo es el único que lo decide: hoy sale de la dirección
 * (vertice.localhost), y las apps de las tiendas van a necesitar otra forma.
 */
export async function gimnasioDelPedido(cabeceras: Headers): Promise<Gimnasio | null> {
  const direccion = direccionDelPedido(cabeceras);
  if (!direccion || direccion === PLATAFORMA) return null;
  const { rows } = await base.query<Gimnasio>('select id, nombre, zona_horaria as "zonaHoraria" from gimnasios where slug = $1', [direccion]);
  return rows[0] ?? null;
}

/** Si el pedido es del panel del super admin (admin.localhost), que no es de ningún gimnasio. */
export const esDeLaPlataforma = (cabeceras: Headers) => direccionDelPedido(cabeceras) === PLATAFORMA;

/** Lo que va antes del dominio, o null si no hay nada. */
function direccionDelPedido(cabeceras: Headers) {
  const direccion = (cabeceras.get('host') ?? '').replace(/:\d+$/, '').toLowerCase();
  const final = `.${delEntorno('DOMINIO')}`;
  return direccion.endsWith(final) ? direccion.slice(0, -final.length) : null;
}
