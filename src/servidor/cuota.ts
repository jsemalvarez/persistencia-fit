import { enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

export type Cuota = {
  estado: 'activa' | 'por_vencer' | 'vencida' | 'pausada' | 'pendiente' | 'cancelada';
  // Según el estado: cuándo vence o venció, desde cuándo está pausada o cancelada, o cuándo empieza. '2027-01-10'
  fecha: string;
  faltan: number; // días desde hoy hasta esa fecha; negativo si ya pasó
};

type Suscripcion = {
  desde: string;
  vence: string; // con los días de pausa ya sumados
  pausadaDesde: string | null; // solo si está en pausa hoy
  canceladaEl: string | null;
  hoy: string;
  diasAviso: number;
};

/**
 * Cómo está la cuota del socio, o null si nunca tuvo una. Se calcula con las fechas, por el reloj del gimnasio.
 * Si tiene varias, vale la que corre hoy; si no hay, la que está por empezar; si tampoco, la última.
 */
export async function cuotaDelSocio(gimnasio: Gimnasio, socioId: string): Promise<Cuota | null> {
  const todas = await suscripciones(gimnasio, socioId);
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

/** De la más vieja a la más nueva. Las fechas van como texto porque son días, sin hora ni zona. */
function suscripciones(gimnasio: Gimnasio, socioId: string): Promise<Suscripcion[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Suscripcion>(
      `select s.desde::text,
         (s.hasta + coalesce(p.dias, 0))::text as vence,
         p.desde::text as "pausadaDesde",
         (s.cancelada_en at time zone $2)::date::text as "canceladaEl",
         hoy::text,
         g.dias_aviso_vencimiento as "diasAviso"
       from suscripciones s
       join gimnasios g on g.id = s.gimnasio_id
       cross join lateral (select (now() at time zone $2)::date as hoy) h
       cross join lateral (
         select sum(hasta - desde + 1)::int as dias,
           max(desde) filter (where hoy between desde and coalesce(hasta, 'infinity')) as desde
         from suscripcion_pausas where suscripcion_id = s.id
       ) p
       where s.socio_id = $1
       order by s.desde, s.cancelada_en nulls last`,
      [socioId, gimnasio.zonaHoraria],
    );
    return rows;
  });
}

const diasEntre = (una: string, otra: string) => (Date.parse(otra) - Date.parse(una)) / 86_400_000;
