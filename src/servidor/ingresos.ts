import type { DiaDeEntradas } from '@/comun/entrada';
import { horaCorta } from '@/comun/fecha';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Las entradas de un socio, para el equipo: verlas y cargar a mano la del que se olvidó. Las que lee la puerta están en entrada.

/** Sus últimos siete días, por el reloj del gimnasio: el último es hoy. Son los que se le pueden cargar. */
export async function ultimosDias(gimnasio: Gimnasio, socio: string): Promise<DiaDeEntradas[]> {
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<{ dia: string; entro: Date | null; cargo: string | null }>(
      `select d.dia::text, e.entro_en as entro, e.nombre as cargo
       from (select (now() at time zone $2)::date - hace as dia from generate_series(0, 6) as hace) d
       left join lateral (
         select i.entro_en, q.nombre from ingresos i left join staff q on q.id = i.cargado_por
         where i.socio_id = $1 and i.entro_en >= d.dia::timestamp at time zone $2 and i.entro_en < (d.dia + 1)::timestamp at time zone $2
         order by i.entro_en desc limit 1
       ) e on true
       order by d.dia`,
      [socio, gimnasio.zonaHoraria],
    ),
  );
  return rows.map(({ dia, entro, cargo }) => ({ dia, entro: entro && { hora: horaCorta(entro, gimnasio.zonaHoraria), cargo } }));
}

/** El día de una dirección: '2026-12-29', o null si es "hoy". Si no es ninguna de las dos cosas, no devuelve nada. */
function leerDia(dia: string): string | null | undefined {
  if (dia === 'hoy') return null;
  const fecha = /^\d{4}-\d\d-\d\d$/.test(dia) ? new Date(dia) : null;
  return fecha && !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(dia) ? dia : undefined;
}

type Resultado = { ok: true } | { error: 'no_existe' | 'fecha' };

/** Anota que vino ese día, y quién lo cargó. Si ya tenía una entrada, queda esa. */
export function cargarIngreso(gimnasio: Gimnasio, staffId: string, socio: string, dia: string): Promise<Resultado> {
  return conRechazos({ fuera_de_fecha: 'fecha' } as const, () => cambiar(gimnasio, staffId, socio, dia, 'select cargar_ingreso($1, $2) is not null as pudo'));
}

/** Saca la que se cargó a mano ese día, si fue un error. Una que leyó la entrada no se puede sacar. */
export function quitarIngreso(gimnasio: Gimnasio, staffId: string, socio: string, dia: string): Promise<Resultado> {
  return cambiar(gimnasio, staffId, socio, dia, 'select quitar_ingreso($1, $2) as pudo');
}

async function cambiar(gimnasio: Gimnasio, staffId: string, socio: string, texto: string, consulta: string): Promise<Resultado> {
  const dia = leerDia(texto);
  if (!esId(socio)) return { error: 'no_existe' };
  if (dia === undefined) return { error: 'fecha' };
  const { rows } = await comoStaff(gimnasio.id, staffId, (db) => db.query<{ pudo: boolean }>(consulta, [socio, dia]));
  return rows[0].pudo ? { ok: true } : { error: 'no_existe' };
}
