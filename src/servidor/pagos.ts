import type { Cuota, Pago } from '@/comun/cuota';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import { comoEsta, cuotasQueCuentan } from '@/servidor/cuota';
import type { Gimnasio } from '@/servidor/gimnasio';

// Lo que pagó un socio, y quitar una cuota mal cargada. Cargarla está en cargar-cuota.

type Pagos = {
  cuota: Cuota | null; // cómo está hoy
  pagos: Pago[]; // de la más nueva a la más vieja, con las que se quitaron
  /** La única que se puede quitar, que es la última, y cómo quedaría el socio sin ella. */
  ultima: { id: string; sinElla: Cuota | null } | null;
};

/** Todas las cuotas de un socio, con lo que pagó por cada una y quién la cargó. */
export async function pagosDelSocio(gimnasio: Gimnasio, socio: string): Promise<Pagos> {
  const [cuotas, pagos] = await Promise.all([
    cuotasQueCuentan(gimnasio, socio),
    enGimnasio(gimnasio.id, async (db) => {
      const { rows } = await db.query<Pago>(
        `select s.id, p.nombre as plan, s.desde::text, vence_el(s.id, s.hasta)::text as vence, s.cancelada_en is not null as cancelada,
           coalesce(g.monto, s.precio)::float8 as monto, g.medio,
           case when g.id is not null then json_build_object('quien', c.nombre || ' ' || c.apellido, 'dia', g.fecha) end as cargo,
           case when q.id is not null then json_build_object('quien', q.nombre || ' ' || q.apellido, 'dia', (s.quitada_en at time zone $2)::date) end as quito
         from suscripciones s
         join planes p on p.id = s.plan_id
         left join pagos g on g.suscripcion_id = s.id
         left join staff c on c.id = g.cargado_por
         left join staff q on q.id = s.quitada_por
         where s.socio_id = $1
         order by s.desde desc, s.quitada_en desc nulls first, s.cancelada_en desc nulls first, s.hasta desc`,
        [socio, gimnasio.zonaHoraria],
      );
      return rows;
    }),
  ]);
  const ultima = cuotas.at(-1);
  return { cuota: comoEsta(cuotas), pagos, ultima: ultima ? { id: ultima.id, sinElla: comoEsta(cuotas.slice(0, -1)) } : null };
}

type Resultado = { ok: true } | { error: 'no_existe' | 'no_es_la_ultima' };

/** Quita una cuota mal cargada: el socio queda como si no la tuviera. Tiene que ser la última. */
export async function quitarCuota(gimnasio: Gimnasio, adminId: string, socio: string, cuota: string): Promise<Resultado> {
  if (!esId(socio) || !esId(cuota)) return { error: 'no_existe' };
  return conRechazos({ no_es_la_ultima: 'no_es_la_ultima' } as const, () =>
    comoStaff(gimnasio.id, adminId, async (db): Promise<Resultado> => {
      const { rows } = await db.query<{ pudo: boolean }>('select quitar_cuota($1, $2) as pudo', [socio, cuota]);
      return rows[0].pudo ? { ok: true } : { error: 'no_existe' };
    }),
  );
}
