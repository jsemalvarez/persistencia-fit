import type { DatosDelSocio } from '@/comun/socio';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Para el personal del gimnasio. Lo que ve cada socio de lo suyo está en rutina, cuota, semana y avisos.

export type SocioDeLaLista = { id: string; nombre: string; apellido: string; correo: string | null };

const COLUMNAS = 'id, nombre, apellido, email as correo';

/** Los socios del gimnasio, por apellido, y si ya tienen rutina. */
export function sociosDelGimnasio(gimnasio: Gimnasio): Promise<(SocioDeLaLista & { conRutina: boolean })[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<SocioDeLaLista & { conRutina: boolean }>(
      `select ${COLUMNAS}, exists (select from rutinas r where r.socio_id = s.id and r.activa) as "conRutina"
       from socios s order by apellido, nombre`,
    );
    return rows;
  });
}

/** Un socio del gimnasio, o null si no hay ninguno con ese id. */
export async function socioDelGimnasio(gimnasio: Gimnasio, id: string): Promise<SocioDeLaLista | null> {
  if (!esId(id)) return null;
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<SocioDeLaLista>(`select ${COLUMNAS} from socios where id = $1`, [id]);
    return rows[0] ?? null;
  });
}

const RECHAZOS = { socios_gimnasio_id_email_key: 'repetido' } as const;

/** Crea un socio, dado de alta hoy. Los datos tienen que venir limpios y revisados. */
export const crearSocio = (gimnasio: Gimnasio, adminId: string, { nombre, apellido, correo }: DatosDelSocio) =>
  conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ id: string }>('select crear_socio($1, $2, $3) as id', [nombre, apellido, correo || null]);
      return rows[0];
    }),
  );

/** Corrige los datos de un socio. Si le cambia el correo, el socio tiene que volver a entrar con el nuevo. */
export async function editarSocio(
  gimnasio: Gimnasio,
  adminId: string,
  id: string,
  { nombre, apellido, correo }: DatosDelSocio,
): Promise<{ id: string } | { error: 'repetido' | 'no_existe' }> {
  if (!esId(id)) return { error: 'no_existe' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ encontrado: boolean }>('select editar_socio($1, $2, $3, $4) as encontrado', [id, nombre, apellido, correo || null]);
      return rows[0].encontrado ? { id } : { error: 'no_existe' as const };
    }),
  );
}
