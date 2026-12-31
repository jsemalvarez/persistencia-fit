import { horaCorta } from '@/comun/fecha';
import { enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Los días van de 0 (lunes) a 6 (domingo).
export type Semana = {
  vino: number[];
  hoy: number;
  entro: string | null; // a qué hora entró hoy, "18:05". Si entró más de una vez, la última
  meta: number | null; // los días que marca su rutina, o null si no tiene
};

/** Los días de esta semana en los que hizo el check-in, y a qué hora entró hoy, por el reloj del gimnasio. */
export function semanaDelSocio(gimnasio: Gimnasio, socioId: string): Promise<Semana> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Omit<Semana, 'entro'> & { entro: Date | null }>(
      `select
         array(
           select distinct extract(isodow from entro_en at time zone $2)::int - 1 as dia
           from ingresos
           where socio_id = $1
             and entro_en >= lunes at time zone $2
             and entro_en < (lunes + interval '7 days') at time zone $2
           order by dia
         ) as vino,
         extract(isodow from ahora)::int - 1 as hoy,
         (select max(entro_en) from ingresos where socio_id = $1 and entro_en >= date_trunc('day', ahora) at time zone $2) as entro,
         (select dias_por_semana from rutinas where socio_id = $1 and activa) as meta
       from (select now() at time zone $2 as ahora) a
       cross join lateral (select date_trunc('week', ahora) as lunes) l`,
      [socioId, gimnasio.zonaHoraria],
    );
    const { entro, ...semana } = rows[0];
    return { ...semana, entro: entro && horaCorta(entro, gimnasio.zonaHoraria) };
  });
}
