import type { DatosDelEquipo, Rol } from '@/comun/equipo';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Quienes trabajan en el gimnasio: sus admins y sus instructores.

export type DelEquipo = { id: string; rol: Rol; nombre: string; apellido: string; correo: string };

const COLUMNAS = 'id, rol, nombre, apellido, email as correo';

/** El equipo del gimnasio: primero los admins, y por apellido. */
export function equipoDelGimnasio(gimnasio: Gimnasio): Promise<DelEquipo[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<DelEquipo>(`select ${COLUMNAS} from staff order by rol, apellido, nombre`);
    return rows;
  });
}

/** Alguien del equipo, o null si no hay nadie con ese id. */
export async function delEquipo(gimnasio: Gimnasio, id: string): Promise<DelEquipo | null> {
  if (!esId(id)) return null;
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<DelEquipo>(`select ${COLUMNAS} from staff where id = $1`, [id]);
    return rows[0] ?? null;
  });
}

const RECHAZOS = { staff_gimnasio_id_email_key: 'repetido', staff_a_si_mismo: 'a_si_mismo' } as const;

/** Suma a alguien, que ya puede entrar con su correo. Los datos tienen que venir limpios y revisados. */
export const sumarAlEquipo = (gimnasio: Gimnasio, adminId: string, { rol, nombre, apellido, correo }: DatosDelEquipo) =>
  conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ id: string }>('select crear_staff($1, $2, $3, $4) as id', [rol, nombre, apellido, correo]);
      return rows[0];
    }),
  );

/** Corrige los datos de alguien. Nadie se cambia a sí mismo el correo ni el rol: así siempre queda un admin que puede entrar. */
export async function editarDelEquipo(
  gimnasio: Gimnasio,
  adminId: string,
  id: string,
  { rol, nombre, apellido, correo }: DatosDelEquipo,
): Promise<{ id: string } | { error: 'repetido' | 'a_si_mismo' | 'no_existe' }> {
  if (!esId(id)) return { error: 'no_existe' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ encontrado: boolean }>('select editar_staff($1, $2, $3, $4, $5) as encontrado', [id, rol, nombre, apellido, correo]);
      return rows[0].encontrado ? { id } : { error: 'no_existe' as const };
    }),
  );
}
