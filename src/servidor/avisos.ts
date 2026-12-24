import { enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

/** El texto del aviso más nuevo de los que se ven hoy, o null si no hay ninguno. */
export function ultimoAviso(gimnasio: Gimnasio): Promise<string | null> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<{ texto: string }>(
      `select texto
       from avisos
       where gimnasio_id = $1 and (now() at time zone $2)::date between desde and coalesce(hasta, 'infinity')
       order by desde desc, creado_en desc
       limit 1`,
      [gimnasio.id, gimnasio.zonaHoraria],
    );
    return rows[0]?.texto ?? null;
  });
}
