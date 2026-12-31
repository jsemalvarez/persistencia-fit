import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { type Cambios, type Descanso, type SerieGuardada, type SerieHecha, type SeriePorHacer, TOPE_PASADO } from '@/comun/entrenamiento';
import type { Musculo, MusculoTrabajado } from '@/comun/musculos';
import { sumarMusculos } from '@/comun/musculos';
import { comoSocio, conRechazos, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// El entrenamiento abierto del socio. La base lo encuentra sola: tiene uno a la vez, o ninguno.

export type EjercicioEnCurso = LasSeries & {
  sesion: string; // en qué entrenamiento
  id: string; // en el catálogo
  nombre: string;
  musculos: MusculoTrabajado[]; // primero el principal
  movimiento: string | null; // cuál es su dibujo en movimiento, si tiene
  nota: string | null;
  otro: string | null; // a cuál pasa si lo deja para después: el pendiente que sigue, o ninguno si es el último que falta
  reemplazo: { id: string; nombre: string; quien: string } | null; // con cuál sigue, si se lo cambiaron a mitad de camino, y quién
  descanso: Descanso | null; // puede ser de una serie de otro ejercicio
  version: string; // cambia si el instructor le toca algo
};

/** Las series de un ejercicio en un entrenamiento: las que puso el instructor, las que hizo y las de antes. */
export type LasSeries = Cambios & {
  series: SeriePorHacer[]; // una por serie: pueden ser distintas entre sí
  hechas: SerieGuardada[]; // las de hoy
  ultima: SerieHecha[]; // las del último entrenamiento en que lo hizo, o ninguna
  mejor: (SerieHecha & { peso: number }) | null; // la de más peso, sin contar hoy
};

/**
 * Un ejercicio del entrenamiento abierto, con lo planificado y lo que ya hizo. Es null si no está entrenando, o si ese día no lo tiene.
 * Si el instructor se lo cambió por otro, trae ese: hay que mirar el id.
 */
export function ejercicioEnCurso(gimnasio: Gimnasio, socioId: string, ejercicioId: string): Promise<EjercicioEnCurso | null> {
  if (!esId(ejercicioId)) return Promise.resolve(null);
  return comoSocio(gimnasio.id, socioId, async (db) => {
    const { rows } = await db.query<Omit<EjercicioEnCurso, 'musculos' | 'descanso' | 'version' | keyof LasSeries> & { principal: Musculo; secundarios: Musculo[] }>(
      `with abierta as materialized (select sesion_abierta() as id)
       select s.id as sesion, e.id, e.nombre, e.movimiento, p.notas as nota, e.musculo_principal as principal, e.musculos_secundarios as secundarios,
         (
           select o.ejercicio_id from rutina_ejercicios o
           where o.rutina_dia_id = p.rutina_dia_id and o.id <> p.id
             and o.series_objetivo > (select count(*) from series h where h.sesion_id = s.id and h.ejercicio_id = o.ejercicio_id)
           order by o.orden < p.orden, o.orden limit 1 -- primero los de más abajo, y después da la vuelta
         ) as otro,
         (
           select json_build_object('id', n.id, 'nombre', n.nombre, 'quien', q.nombre)
           from rutina_ejercicios o join ejercicios n on n.id = o.ejercicio_id join staff q on q.id = o.cambiado_por
           where o.rutina_dia_id = p.rutina_dia_id and o.en_lugar_de = p.ejercicio_id
             and o.series_objetivo > (select count(*) from series h where h.sesion_id = s.id and h.ejercicio_id = o.ejercicio_id)
           order by o.orden limit 1
         ) as reemplazo
       from abierta
       join sesiones s on s.id = abierta.id
       join rutina_ejercicios p on p.rutina_dia_id = s.plan_id
       join ejercicios e on e.id = p.ejercicio_id
       where $1 in (p.ejercicio_id, p.en_lugar_de)
       order by p.ejercicio_id = $1 desc, p.orden desc limit 1`,
      [ejercicioId],
    );
    if (rows.length === 0) return null;
    const { principal, secundarios, ...ejercicio } = rows[0];
    const lasSeries = await seriesDe(db, ejercicio.sesion, ejercicio.id);
    if (!lasSeries) return null;
    const { series, hechas, cambio, ajusto } = lasSeries;
    return {
      ...ejercicio,
      ...lasSeries,
      musculos: sumarMusculos([{ series: series.length, principal, secundarios }]),
      descanso: await descansoDe(db, ejercicio.sesion),
      version: createHash('md5').update(JSON.stringify([ejercicio, series, hechas, cambio, ajusto])).digest('hex'),
    };
  });
}

/** Las series de un ejercicio en un entrenamiento abierto. Es null si ese día no lo tiene: pueden sacarlo de la rutina mientras entrena. */
export async function seriesDe(db: PoolClient, sesion: string, ejercicio: string): Promise<LasSeries | null> {
  const { rows } = await db.query<LasSeries>(
    `with anteriores as (
       select h.sesion_id, h.numero, h.reps, h.peso_kg, a.inicio
       from sesiones s
       join sesiones a on a.socio_id = s.socio_id and a.fin is not null
       join series h on h.sesion_id = a.id
       where s.id = $1 and h.ejercicio_id = $2
     )
     select
       series_planificadas(p) as series,
       (select json_build_object('quien', q.nombre, 'enLugarDe', e.nombre) from staff q, ejercicios e where q.id = p.cambiado_por and e.id = p.en_lugar_de) as cambio,
       (select q.nombre from staff q where q.id = p.ajustado_por) as ajusto,
       coalesce((
         select json_agg(json_build_object('id', h.id, 'reps', h.reps, 'peso', h.peso_kg, 'corrigio', q.nombre) order by h.numero)
         from series h left join staff q on q.id = h.corregida_por
         where h.sesion_id = s.id and h.ejercicio_id = p.ejercicio_id
       ), '[]') as hechas,
       coalesce((
         select json_agg(json_build_object('reps', reps, 'peso', peso_kg) order by numero)
         from anteriores where sesion_id = (select sesion_id from anteriores order by inicio desc limit 1)
       ), '[]') as ultima,
       (
         select json_build_object('reps', reps, 'peso', peso_kg)
         from anteriores where peso_kg is not null order by peso_kg desc, reps desc limit 1
       ) as mejor
     from sesiones s
     join rutina_ejercicios p on p.rutina_dia_id = s.plan_id
     where s.id = $1 and p.ejercicio_id = $2`,
    [sesion, ejercicio],
  );
  return rows[0] ?? null;
}

/** El descanso que corre en ese entrenamiento. Es null si ya avisó que estaba, si se pasó de largo o si el instructor no puso cuánto dura. */
export async function descansoDe(db: PoolClient, sesion: string | null): Promise<Descanso | null> {
  const { rows } = await db.query<Descanso>(
    `select u.ejercicio_id as ejercicio, u.numero, p.descanso_sugerido_seg as dura,
       floor(extract(epoch from u.registrada_en) * 1000)::float8 as desde, floor(extract(epoch from now()) * 1000)::float8 as ahora
     from (select * from series where sesion_id = $1 order by registrada_en desc limit 1) as u
     join sesiones s on s.id = u.sesion_id
     join rutina_ejercicios p on p.rutina_dia_id = s.plan_id and p.ejercicio_id = u.ejercicio_id
     where u.descanso_seg is null and now() <= u.registrada_en + make_interval(secs => p.descanso_sugerido_seg + $2)`,
    [sesion, TOPE_PASADO],
  );
  return rows[0] ?? null;
}

/**
 * Abre un entrenamiento con ese día de su rutina. Si ya tenía uno abierto, sigue con ese.
 * Si hoy no mostró su pase no lo abre, para poder avisarle. Con igual, empieza lo mismo: ya lo sabe.
 */
export async function empezarEntrenamiento(
  gimnasio: Gimnasio,
  socioId: string,
  diaId: string,
  igual = false,
): Promise<{ id: string } | { error: 'no_existe' | 'sin_entrada' }> {
  if (!esId(diaId)) return { error: 'no_existe' };
  return comoSocio(gimnasio.id, socioId, async (db) => {
    if (!igual) {
      const { rows: [{ falta }] } = await db.query<{ falta: boolean }>('select sesion_abierta() is null and falta_la_entrada($1) as falta', [socioId]);
      if (falta) return { error: 'sin_entrada' as const };
    }
    const { rows: [{ id }] } = await db.query<{ id: string | null }>('select empezar_entrenamiento($1) as id', [diaId]);
    return id ? { id } : { error: 'no_existe' as const };
  });
}

const RECHAZOS = { fuera_del_dia: 'ejercicio', otra_serie: 'otra_serie' } as const;

/** Guarda una serie recién hecha. La serie tiene que venir de leerSerie. Mandarla dos veces no la repite. */
export async function guardarSerie(
  gimnasio: Gimnasio,
  socioId: string,
  { ejercicio, numero, serie }: { ejercicio: string; numero: number; serie: SerieHecha },
): Promise<{ ok: true } | { error: 'cerrado' | 'ejercicio' | 'otra_serie' }> {
  if (!esId(ejercicio)) return { error: 'ejercicio' };
  return conRechazos(RECHAZOS, () =>
    comoSocio(gimnasio.id, socioId, async (db) => {
      const { rows } = await db.query<{ pudo: boolean }>('select guardar_serie($1, $2, $3, $4) as pudo', [ejercicio, numero, serie.reps, serie.peso]);
      return rows[0].pudo ? { ok: true as const } : { error: 'cerrado' as const };
    }),
  );
}

/** Saca la última serie de un ejercicio, si la marcó sin querer. */
export async function deshacerSerie(gimnasio: Gimnasio, socioId: string, ejercicio: string, numero: number): Promise<{ ok: true } | { error: 'otra_serie' }> {
  if (!esId(ejercicio)) return { error: 'otra_serie' };
  const { rows } = await comoSocio(gimnasio.id, socioId, (db) => db.query<{ pudo: boolean }>('select deshacer_serie($1, $2) as pudo', [ejercicio, numero]));
  return rows[0].pudo ? { ok: true } : { error: 'otra_serie' };
}

/** Deja para después el que estaba haciendo y pasa a otro ejercicio de ese día. */
export async function pasarAEjercicio(gimnasio: Gimnasio, socioId: string, ejercicio: string): Promise<{ ok: true } | { error: 'cerrado' | 'ejercicio' }> {
  if (!esId(ejercicio)) return { error: 'ejercicio' };
  return conRechazos({ fuera_del_dia: 'ejercicio' } as const, async () => {
    const { rows } = await comoSocio(gimnasio.id, socioId, (db) => db.query<{ pudo: boolean }>('select pasar_a_ejercicio($1) as pudo', [ejercicio]));
    return rows[0].pudo ? { ok: true as const } : { error: 'cerrado' as const };
  });
}

/** Avisa que ya descansó de esa serie. Si ese descanso ya había terminado, no cambia nada. */
export async function terminarDescanso(gimnasio: Gimnasio, socioId: string, ejercicio: string, numero: number): Promise<void> {
  if (esId(ejercicio)) await comoSocio(gimnasio.id, socioId, (db) => db.query('select terminar_descanso($1, $2)', [ejercicio, numero]));
}

/** Cierra el entrenamiento, con la hora de la última serie. Devuelve cuál fue, o null si no quedó ninguno: no estaba entrenando, o no hizo ninguna serie. */
export function terminarEntrenamiento(gimnasio: Gimnasio, socioId: string): Promise<{ id: string | null }> {
  return comoSocio(gimnasio.id, socioId, async (db) => {
    const { rows: [{ abierta }] } = await db.query<{ abierta: string | null }>('select sesion_abierta() as abierta');
    await db.query('select terminar_entrenamiento()');
    const { rowCount } = await db.query('select from sesiones where id = $1', [abierta]);
    return { id: rowCount ? abierta : null };
  });
}
