import type { DatosDelEjercicio } from '@/comun/ejercicio';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

/** Uno propio es del gimnasio y se puede corregir. Los demás son comunes a todos. */
export type EjercicioDelCatalogo = DatosDelEjercicio & { id: string; propio: boolean };

/** Los ejercicios que se pueden usar en una rutina: los comunes a todos los gimnasios y los propios. */
export function catalogoDeEjercicios(gimnasio: Gimnasio): Promise<EjercicioDelCatalogo[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<EjercicioDelCatalogo>(
      `select id, nombre, musculo_principal as principal, musculos_secundarios as secundarios, gimnasio_id is not null as propio
       from ejercicios order by nombre`,
    );
    return rows;
  });
}

const RECHAZOS = {
  ejercicio_comun: 'repetido',
  un_ejercicio_por_nombre: 'repetido',
  ejercicios_gimnasio_id_nombre_key: 'repetido',
} as const;

/** Suma un ejercicio propio del gimnasio o, con id, lo corrige. Los datos tienen que venir de leerEjercicio. */
export async function guardarEjercicio(
  gimnasio: Gimnasio,
  staffId: string,
  { nombre, principal, secundarios }: DatosDelEjercicio,
  id: string | null = null,
): Promise<{ id: string } | { error: 'repetido' | 'no_existe' }> {
  if (id !== null && !esId(id)) return { error: 'no_existe' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, staffId, async (db) => {
      const { rows } = await db.query<{ id: string | null }>('select guardar_ejercicio($1, $2, $3, $4) as id', [id, nombre, principal, secundarios]);
      return rows[0].id ? { id: rows[0].id } : { error: 'no_existe' as const };
    }),
  );
}
