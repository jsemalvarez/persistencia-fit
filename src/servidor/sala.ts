import type { PoolClient } from 'pg';
import { type SerieHecha, TOPE_PASADO } from '@/comun/entrenamiento';
import { DIAS_SIN_VENIR, type EnLaSala, type Ficha, type Reemplazos, type Sala } from '@/comun/sala';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import { seriesDe } from '@/servidor/entrenamiento';
import type { Gimnasio } from '@/servidor/gimnasio';

/**
 * Quiénes están entrenando ahora. Solo mira: no cierra los entrenamientos olvidados.
 * El orden es el de llegada y no cambia, para que nadie se mueva justo cuando el instructor va a tocar.
 * Con el id de un socio trae también su ficha. Si no está entrenando, la ficha es null.
 */
export function quienesEntrenan(gimnasio: Gimnasio, socio: string | null = null): Promise<Sala> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows: [{ ahora }] } = await db.query<{ ahora: number }>('select floor(extract(epoch from now()) * 1000)::float8 as ahora');
    const { rows } = await db.query<EnLaSala & { sesion: string }>(
      `select s.id as sesion, o.id, o.nombre, o.apellido, d.nombre as dia, va.ejercicio, va.series, va.hechas, va.completo,
         floor(extract(epoch from s.inicio) * 1000)::float8 as inicio,
         floor(extract(epoch from u.registrada_en) * 1000)::float8 as ultima,
         case when u.descansando then u.dura end as descanso,
         floor(extract(epoch from coalesce(u.registrada_en + make_interval(secs => coalesce(u.descanso_seg, 0)), s.inicio)) * 1000)::float8 as desde,
         case when falto.dias is null or falto.dias >= $3 then json_build_object('dias', falto.dias, 'hablo', q.nombre) end as alerta,
         falta_la_entrada(o.id) as "sinEntrada"
       from sesiones s
       join socios o on o.id = s.socio_id and o.baja_en is null
       left join staff q on q.id = s.hablado_por
       join rutina_dias d on d.id = s.rutina_dia_id
       left join lateral (
         select h.registrada_en, h.descanso_seg, p.descanso_sugerido_seg as dura,
           h.descanso_seg is null and now() <= h.registrada_en + make_interval(secs => p.descanso_sugerido_seg + $1) as descansando
         from series h
         left join rutina_ejercicios p on p.rutina_dia_id = s.plan_id and p.ejercicio_id = h.ejercicio_id
         where h.sesion_id = s.id
         order by h.registrada_en desc limit 1
       ) u on true
       -- El ejercicio en el que está. Si ya lo terminó, sigue ahí mientras descansa, y después va el primero que le falta.
       cross join lateral (
         select json_build_object('id', e.id, 'nombre', e.nombre) as ejercicio, p.series_objetivo as series, c.hechas, bool_and(c.hechas >= p.series_objetivo) over () as completo
         from rutina_ejercicios p
         join ejercicios e on e.id = p.ejercicio_id
         cross join lateral (select count(*)::int as hechas from series h where h.sesion_id = s.id and h.ejercicio_id = p.ejercicio_id) c
         where p.rutina_dia_id = s.plan_id
         order by
           p.ejercicio_id is not distinct from s.ejercicio_id and (c.hechas < p.series_objetivo or u.descansando is true) desc,
           c.hechas < p.series_objetivo desc,
           p.ejercicio_id is not distinct from s.ejercicio_id desc,
           p.orden
         limit 1
       ) va
       -- Cuántos días pasaron desde la última vez que vino, haya entrenado o no. El check-in de hoy no cuenta: es el de esta visita.
       cross join lateral (
         select (s.inicio at time zone $2)::date - (greatest(
           (select max(a.inicio) from sesiones a where a.socio_id = s.socio_id and a.fin is not null),
           (select max(i.entro_en) from ingresos i where i.socio_id = s.socio_id and i.entro_en < date_trunc('day', s.inicio at time zone $2) at time zone $2)
         ) at time zone $2)::date as dias
       ) falto
       where s.fin is null and sigue_en_pie(s)
       order by s.inicio, s.id`,
      [TOPE_PASADO, gimnasio.zonaHoraria, DIAS_SIN_VENIR],
    );
    const elegido = rows.find(({ id }) => id === socio);
    return {
      ahora,
      gente: rows.map(({ sesion, ...persona }) => persona),
      ficha: elegido ? await fichaDe(db, elegido) : null,
    };
  });
}

async function fichaDe(db: PoolClient, { id, sesion, ejercicio }: EnLaSala & { sesion: string }): Promise<Ficha | null> {
  const suyas = await seriesDe(db, sesion, ejercicio.id);
  if (!suyas) return null;
  const { series, hechas, ultima, cambio, ajusto } = suyas;
  // Si las series son distintas entre sí, la carga es la de una que le falta: cuando las hizo todas, no hay cuál.
  const { rows: [enSuRutina] } = await db.query<Ficha['enSuRutina']>(
    `select coalesce(bool_or(p.ejercicio_id = $2 and ($3 or not exists (select from rutina_series r where r.rutina_ejercicio_id = p.id))), false) as carga,
       count(p.id) > 0 as ejercicio
     from sesiones s
     join rutina_ejercicios hoy on hoy.rutina_dia_id = s.plan_id and hoy.ejercicio_id = $2
     join rutina_ejercicios p on p.rutina_dia_id = s.rutina_dia_id and p.ejercicio_id in (hoy.ejercicio_id, hoy.en_lugar_de)
     where s.id = $1`,
    [sesion, ejercicio.id, hechas.length < series.length],
  );
  return { socio: id, sesion, ejercicio: ejercicio.id, series, hechas, ultima, cambio, ajusto, enSuRutina };
}

/** Alguien del equipo ya habló con un socio que está entrenando. Si otro lo anotó antes, queda ese. Si el socio ya terminó, no pasa nada. */
export async function yaHablaron(gimnasio: Gimnasio, staffId: string, socio: string): Promise<void> {
  if (esId(socio)) await comoStaff(gimnasio.id, staffId, (db) => db.query('select ya_hablaron($1)', [socio]));
}

/**
 * Arregla una serie que quedó mal anotada, y guarda quién lo hizo. La serie tiene que venir de leerSerie.
 * Si el socio la deshizo mientras tanto, ya no hay qué corregir.
 */
export async function corregirSerie(gimnasio: Gimnasio, staffId: string, id: string, serie: SerieHecha): Promise<{ ok: true } | { error: 'no_existe' }> {
  if (!esId(id)) return { error: 'no_existe' };
  const { rows } = await comoStaff(gimnasio.id, staffId, (db) =>
    db.query<{ pudo: boolean }>('select corregir_serie($1, $2, $3) as pudo', [id, serie.reps, serie.peso]),
  );
  return rows[0].pudo ? { ok: true } : { error: 'no_existe' };
}

/** Qué se cambia: un ejercicio de un entrenamiento. Con siempre, también en la rutina de ese socio. */
export type PorCambiar = { sesion: string; ejercicio: string; siempre: boolean };

const RECHAZOS = { ya_la_hizo: 'ya_la_hizo', fuera_de_la_rutina: 'rutina', ya_esta: 'ya_esta', ejercicio_ajeno: 'ejercicio' } as const;

export type NoSePudo = { error: 'no_existe' | (typeof RECHAZOS)[keyof typeof RECHAZOS] };

/**
 * Cambia la carga de las series que le faltan. Si son distintas entre sí, solo la de la que sigue: por eso va cuál era al abrir.
 * El peso tiene que venir de leerCarga.
 */
export const ajustarCarga = (gimnasio: Gimnasio, staffId: string, { sesion, ejercicio, siempre }: PorCambiar, serie: number, peso: number) =>
  cambiar(gimnasio, staffId, [sesion, ejercicio], 'select ajustar_carga($1, $2, $3, $4, $5) as pudo', [sesion, ejercicio, serie, peso, siempre]);

/** Le pone otro ejercicio en lugar de ese. Lo que ya hizo queda, y con el nuevo hace las series que le faltan. */
export const cambiarEjercicio = (gimnasio: Gimnasio, staffId: string, { sesion, ejercicio, siempre }: PorCambiar, nuevo: string) =>
  cambiar(gimnasio, staffId, [sesion, ejercicio, nuevo], 'select cambiar_ejercicio($1, $2, $3, $4) as pudo', [sesion, ejercicio, nuevo, siempre]);

async function cambiar(gimnasio: Gimnasio, staffId: string, ids: string[], consulta: string, datos: unknown[]): Promise<{ ok: true } | NoSePudo> {
  if (!ids.every(esId)) return { error: 'no_existe' };
  return conRechazos(RECHAZOS, async () => {
    const { rows } = await comoStaff(gimnasio.id, staffId, (db) => db.query<{ pudo: boolean }>(consulta, datos));
    return rows[0].pudo ? { ok: true as const } : { error: 'no_existe' as const };
  });
}

/** Por cuáles se le puede cambiar un ejercicio. Es null si ya no está en lo que tiene que hacer. */
export async function reemplazosDe(gimnasio: Gimnasio, sesion: string, ejercicio: string): Promise<Reemplazos | null> {
  if (!esId(sesion) || !esId(ejercicio)) return null;
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<Reemplazos>(
      `select e.musculo_principal as musculo, coalesce((
         select json_agg(json_build_object('id', o.id, 'nombre', o.nombre, 'tenia', o.id is not distinct from p.en_lugar_de)
           order by o.id is not distinct from p.en_lugar_de desc, o.nombre)
         from ejercicios o
         where o.id = p.en_lugar_de or o.musculo_principal = e.musculo_principal and not exists (
           select from rutina_ejercicios ya where ya.rutina_dia_id in (s.plan_id, s.rutina_dia_id) and ya.ejercicio_id = o.id
         )
       ), '[]') as ejercicios
       from sesiones s
       join rutina_ejercicios p on p.rutina_dia_id = s.plan_id and p.ejercicio_id = $2
       join ejercicios e on e.id = p.ejercicio_id
       where s.id = $1`,
      [sesion, ejercicio],
    ),
  );
  return rows[0] ?? null;
}

export type SinRutina = { id: string; nombre: string; apellido: string; alta: string; hoy: boolean };

/** Los socios que todavía no tienen rutina, primero los que se anotaron último. Van hasta cinco, y cuántos son en total. */
export function rutinasPorArmar(gimnasio: Gimnasio): Promise<{ total: number; socios: SinRutina[] }> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<SinRutina & { total: number }>(
      `select s.id, s.nombre, s.apellido, s.fecha_alta::text as alta, s.fecha_alta = (now() at time zone $1)::date as hoy, count(*) over ()::int as total
       from socios s
       where s.baja_en is null and not exists (select from rutinas r where r.socio_id = s.id and r.activa)
       order by s.fecha_alta desc, s.apellido, s.nombre
       limit 5`,
      [gimnasio.zonaHoraria],
    );
    return { total: rows[0]?.total ?? 0, socios: rows.map(({ id, nombre, apellido, alta, hoy }) => ({ id, nombre, apellido, alta, hoy })) };
  });
}
