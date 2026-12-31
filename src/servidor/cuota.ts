import type { Cuota } from '@/comun/cuota';
import { diasEntre } from '@/comun/fecha';
import { enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

type Suscripcion = {
  id: string;
  socio: string;
  desde: string;
  vence: string; // con los días de pausa ya sumados
  pausadaDesde: string | null; // solo si está en pausa hoy
  canceladaEl: string | null;
  hoy: string;
  diasAviso: number;
};

/** Cómo está la cuota del socio, o null si nunca tuvo una. Se calcula con las fechas, por el reloj del gimnasio. */
export const cuotaDelSocio = async (gimnasio: Gimnasio, socioId: string) => comoEsta(await cuotasQueCuentan(gimnasio, socioId));

/** Si tiene varias, vale la que corre hoy; si no hay, la que está por empezar; si tampoco, la última. */
export function comoEsta(todas: Suscripcion[]): Cuota | null {
  const ultima = todas.at(-1);
  if (!ultima) return null;

  const { hoy, diasAviso } = ultima;
  const cuota = (estado: Cuota['estado'], fecha: string): Cuota => ({ estado, fecha, faltan: diasEntre(hoy, fecha) });

  const vigentes = todas.filter((una) => !una.canceladaEl);
  const actual = vigentes.findLast((una) => una.desde <= hoy && (una.pausadaDesde || una.vence >= hoy));
  if (actual?.pausadaDesde) return cuota('pausada', actual.pausadaDesde);
  if (actual) {
    // Si ya pagó la que sigue, vence cuando termine esa.
    let { vence } = actual;
    for (const una of vigentes) if (una.vence > vence && diasEntre(vence, una.desde) <= 1) vence = una.vence;
    return cuota(diasEntre(hoy, vence) <= diasAviso ? 'por_vencer' : 'activa', vence);
  }

  const proxima = vigentes.find((una) => una.desde > hoy);
  if (proxima) return cuota('pendiente', proxima.desde);
  return ultima.canceladaEl ? cuota('cancelada', ultima.canceladaEl) : cuota('vencida', ultima.vence);
}

/**
 * De la más vieja a la más nueva, sin las que se quitaron. Las fechas van como texto porque son días, sin hora ni zona.
 * Sin socio, trae las de todos los del gimnasio, pero solo las que pueden decir cómo está cada uno hoy: las que ya pasaron se juntan de a miles.
 */
export function cuotasQueCuentan(gimnasio: Gimnasio, socioId?: string): Promise<Suscripcion[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Suscripcion>(
      `select s.id, s.socio_id as socio, s.desde::text,
         vence_el(s.id, s.hasta)::text as vence,
         p.desde::text as "pausadaDesde",
         (s.cancelada_en at time zone $2)::date::text as "canceladaEl",
         hoy::text,
         g.dias_aviso_vencimiento as "diasAviso"
       from (
         select *, row_number() over (partition by socio_id order by desde desc, cancelada_en desc nulls first, hasta desc) = 1 as es_la_ultima
         from suscripciones where ($1::uuid is null or socio_id = $1) and quitada_en is null
       ) s
       join gimnasios g on g.id = s.gimnasio_id
       cross join lateral (select (now() at time zone $2)::date as hoy) h
       cross join lateral (
         select max(desde) as desde from suscripcion_pausas
         where suscripcion_id = s.id and hoy between desde and coalesce(hasta, 'infinity')
       ) p
       where $1 is not null or s.es_la_ultima or s.hasta >= hoy
         or exists (select from suscripcion_pausas where suscripcion_id = s.id) -- la pausa puede haberla corrido hasta hoy
       order by s.desde, s.cancelada_en nulls last, s.hasta`,
      [socioId ?? null, gimnasio.zonaHoraria],
    );
    return rows;
  });
}
