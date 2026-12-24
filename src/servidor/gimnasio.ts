import { base } from '@/servidor/base';
import { delEntorno } from '@/servidor/entorno';

export type Gimnasio = { id: string; nombre: string; zonaHoraria: string };

/**
 * De qué gimnasio es un pedido. Es el único lugar que lo decide: hoy sale de la dirección
 * (vertice.localhost), y las apps de las tiendas van a necesitar otra forma.
 */
export async function gimnasioDelPedido(cabeceras: Headers): Promise<Gimnasio | null> {
  const direccion = (cabeceras.get('host') ?? '').replace(/:\d+$/, '').toLowerCase();
  const final = `.${delEntorno('DOMINIO')}`;
  if (!direccion.endsWith(final)) return null;
  const { rows } = await base.query<Gimnasio>('select id, nombre, zona_horaria as "zonaHoraria" from gimnasios where slug = $1', [
    direccion.slice(0, -final.length),
  ]);
  return rows[0] ?? null;
}
