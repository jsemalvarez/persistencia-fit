import type { PoolClient } from 'pg';
import { PLATAFORMA } from '@/comun/plataforma';
import { enGimnasio, transaccion } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

/** Alguien que puede entrar, y qué es en ese lugar. */
export type Persona = { rol: 'socio' | 'instructor' | 'admin' | 'super-admin'; id: string; nombre: string; color: string };

/** Por dónde se entra, y quiénes pueden. El ingreso es el mismo para todas: cambia a quién reconoce. */
export type Puerta = {
  id: string; // para que los límites de una no cuenten en otra
  nombre: string; // con el que se firma el correo
  gimnasio?: Gimnasio; // la plataforma no es de ninguno
  correosDesconocidosPorHora: number; // por conexión
  trabajar: <T>(tarea: (db: PoolClient) => Promise<T>) => Promise<T>;
  listas: Lista[]; // dónde buscar. Quien está en más de una entra por la primera
};

/** Una tabla con email y usuario_id. Es SQL: va siempre escrito acá, nunca viene de afuera. */
type Lista = { tabla: string; quienes?: string; rol: string; nombreCompleto: string; color: string };

const CON_APELLIDO = `nombre || ' ' || apellido`;
const SIN_COLOR = `'azul'`; // solo los socios eligen el suyo

// Recepción se suma cuando exista su pantalla.
const STAFF: Lista = { tabla: 'staff', quienes: `rol in ('admin', 'instructor')`, rol: 'rol', nombreCompleto: CON_APELLIDO, color: SIN_COLOR };
const SOCIOS: Lista = { tabla: 'socios', quienes: 'baja_en is null', rol: `'socio'`, nombreCompleto: CON_APELLIDO, color: 'color' };
const SUPER_ADMINS: Lista = { tabla: 'super_admins', rol: `'super-admin'`, nombreCompleto: 'nombre', color: SIN_COLOR };

/** La de cada gimnasio, para su equipo y sus socios. */
export const puertaDelGimnasio = (gimnasio: Gimnasio): Puerta => ({
  id: gimnasio.id,
  nombre: gimnasio.nombre,
  gimnasio,
  correosDesconocidosPorHora: 50, // es alto porque en el gimnasio todos salen por el mismo wifi
  trabajar: (tarea) => enGimnasio(gimnasio.id, tarea),
  listas: [STAFF, SOCIOS],
});

/** La del panel de la plataforma, para los super admin. */
export const PUERTA_DE_LA_PLATAFORMA: Puerta = {
  id: 'plataforma',
  nombre: PLATAFORMA,
  correosDesconocidosPorHora: 10,
  trabajar: transaccion,
  listas: [SUPER_ADMINS],
};

/** El nombre completo de quien tiene ese correo, o null si no puede entrar por esta puerta. */
export async function nombrePorCorreo(db: PoolClient, { listas }: Puerta, correo: string): Promise<string | null> {
  for (const { tabla, quienes = 'true', nombreCompleto } of listas) {
    const { rows } = await db.query<{ nombre: string }>(`select ${nombreCompleto} as nombre from ${tabla} where email = $1 and ${quienes}`, [correo]);
    if (rows[0]) return rows[0].nombre;
  }
  return null;
}

/** Si es el correo de un socio dado de baja. Solo sirve para explicarle por qué no puede entrar. */
export async function estaDeBaja(db: PoolClient, { gimnasio }: Puerta, correo: string): Promise<boolean> {
  if (!gimnasio) return false;
  const { rowCount } = await db.query('select from socios where email = $1 and baja_en is not null', [correo]);
  return rowCount === 1;
}

/** Quién es ese usuario en esta puerta, o null si acá no es nadie. */
export async function personaPorUsuario(db: PoolClient, { listas }: Puerta, usuarioId: string): Promise<Persona | null> {
  for (const { tabla, quienes = 'true', rol, color } of listas) {
    const { rows } = await db.query<Persona>(
      `select ${rol} as rol, id, nombre, ${color} as color from ${tabla} where usuario_id = $1 and ${quienes}`,
      [usuarioId],
    );
    if (rows[0]) return rows[0];
  }
  return null;
}

/**
 * Une al usuario con lo que hoy tiene su correo, en todas las listas de la puerta. Manda el correo que está cargado:
 * si se lo cambiaron a otra persona, el usuario pasa a la nueva. Por eso primero lo saca de donde ya no corresponde:
 * un correo que era del admin y pasa a un socio no puede seguir entrando al panel.
 */
export async function enlazar(db: PoolClient, { listas }: Puerta, correo: string, usuarioId: string) {
  for (const { tabla } of listas) {
    await db.query(`update ${tabla} set usuario_id = null where usuario_id = $1 and email is distinct from $2`, [usuarioId, correo]);
    await db.query(`update ${tabla} set usuario_id = $1 where email = $2`, [usuarioId, correo]);
  }
}
