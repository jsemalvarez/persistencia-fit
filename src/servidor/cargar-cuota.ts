import { type AntesDeCargar, type DatosDeLaCuota, revisarCuota, venceEl } from '@/comun/cuota';
import { leerPrecio, type Vencimiento } from '@/comun/plan';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Cargarle la cuota a un socio. Cómo queda después, lo dice cuota.

const ANTES_DE_CARGAR = `
  select (now() at time zone $2)::date::text as hoy, u.vence::text, u.plan_id as plan
  from (select) s
  left join lateral (
    select vence_el(id, hasta) as vence, plan_id from suscripciones
    where socio_id = $1 and cancelada_en is null and quitada_en is null order by vence desc limit 1
  ) u on true`;

/** Hasta cuándo pagó y de qué plan fue la última, sin contar las canceladas ni las quitadas. */
export function antesDeCargar(gimnasio: Gimnasio, socio: string): Promise<AntesDeCargar> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<AntesDeCargar>(ANTES_DE_CARGAR, [socio, gimnasio.zonaHoraria]);
    return rows[0];
  });
}

const RECHAZOS = { cuota_encimada: 'encimada', dado_de_baja: 'no_existe' } as const;

type Resultado = { hasta: string } | { error: 'datos' | 'no_existe' | 'plan' | 'encimada' };

/** Carga una cuota y su pago, y devuelve el último día que cubre. Los datos tienen que venir limpios. */
export async function cargarCuota(gimnasio: Gimnasio, adminId: string, socio: string, datos: DatosDeLaCuota): Promise<Resultado> {
  if (!esId(socio)) return { error: 'no_existe' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db): Promise<Resultado> => {
      const { rows: [antes] } = await db.query<AntesDeCargar>(ANTES_DE_CARGAR, [socio, gimnasio.zonaHoraria]);
      if (Object.keys(revisarCuota(datos, antes)).length > 0) return { error: 'datos' };
      const { rows: [plan] } = await db.query<{ vencimiento: Vencimiento }>('select vencimiento from planes where id = $1 and activo', [
        esId(datos.plan) ? datos.plan : null,
      ]);
      if (!plan) return { error: 'plan' };

      const hasta = venceEl(plan.vencimiento, datos.desde);
      const { rows } = await db.query<{ id: string | null }>('select cargar_cuota($1, $2, $3, $4, $5, $6) as id', [
        socio,
        datos.plan,
        datos.desde,
        hasta,
        leerPrecio(datos.precio),
        datos.medio,
      ]);
      return rows[0].id ? { hasta } : { error: 'no_existe' };
    }),
  );
}
