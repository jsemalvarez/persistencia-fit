import type { PoolClient } from 'pg';
import { type Descanso, type SerieHecha, type SeriePorHacer, TOPE_PASADO } from '@/comun/entrenamiento';
import type { Musculo, MusculoTrabajado } from '@/comun/musculos';
import { sumarMusculos } from '@/comun/musculos';
import { comoSocio, conRechazos, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// El entrenamiento abierto del socio. La base lo encuentra sola: tiene uno a la vez, o ninguno.

export type EjercicioEnCurso = {
  sesion: string; // en qué entrenamiento
  id: string; // en el catálogo
  nombre: string;
  series: SeriePorHacer[]; // una por serie: pueden ser distintas entre sí
  musculos: MusculoTrabajado[]; // primero el principal
  movimiento: string | null; // cuál es su dibujo en movimiento, si tiene
  nota: string | null;
  hechas: SerieHecha[]; // las de hoy
  ultima: SerieHecha[]; // las del último entrenamiento en que lo hizo, o ninguna
  mejor: (SerieHecha & { peso: number }) | null; // la de más peso, sin contar hoy
  otro: string | null; // a cuál pasa si lo deja para después: el pendiente que sigue, o ninguno si es el último que falta
  descanso: Descanso | null; // puede ser de una serie de otro ejercicio
};

/** Un ejercicio del entrenamiento abierto, con lo planificado y lo que ya hizo. Es null si no está entrenando, o si ese día no lo tiene. */
export function ejercicioEnCurso(gimnasio: Gimnasio, socioId: string, ejercicioId: string): Promise<EjercicioEnCurso | null> {
  if (!esId(ejercicioId)) return Promise.resolve(null);
  return comoSocio(gimnasio.id, socioId, async (db) => {
    const { rows } = await db.query<Omit<EjercicioEnCurso, 'musculos' | 'descanso'> & { principal: Musculo; secundarios: Musculo[] }>(
      `with abierta as materialized (select sesion_abierta() as id),
       anteriores as (
         select h.sesion_id, h.numero, h.reps, h.peso_kg, s.inicio
         from series h join sesiones s on s.id = h.sesion_id
         where s.socio_id = $1 and h.ejercicio_id = $2 and s.fin is not null
       )
       select s.id as sesion, e.id, e.nombre, e.movimiento, p.notas as nota, e.musculo_principal as principal, e.musculos_secundarios as secundarios,
         (
           select json_agg(json_build_object(
             'min', coalesce(r.reps_min, p.reps_min),
             'max', coalesce(r.reps_max, p.reps_max),
             'peso', coalesce(r.peso_sugerido_kg, p.peso_sugerido_kg)
           ) order by n.numero)
           from generate_series(1, p.series_objetivo) as n (numero)
           left join rutina_series r on r.rutina_ejercicio_id = p.id and r.numero = n.numero
         ) as series,
         coalesce((
           select json_agg(json_build_object('reps', h.reps, 'peso', h.peso_kg) order by h.numero)
           from series h where h.sesion_id = s.id and h.ejercicio_id = e.id
         ), '[]') as hechas,
         coalesce((
           select json_agg(json_build_object('reps', reps, 'peso', peso_kg) order by numero)
           from anteriores where sesion_id = (select sesion_id from anteriores order by inicio desc limit 1)
         ), '[]') as ultima,
         (
           select json_build_object('reps', reps, 'peso', peso_kg)
           from anteriores where peso_kg is not null order by peso_kg desc, reps desc limit 1
         ) as mejor,
         (
           select o.ejercicio_id from rutina_ejercicios o
           where o.rutina_dia_id = p.rutina_dia_id and o.id <> p.id
             and o.series_objetivo > (select count(*) from series h where h.sesion_id = s.id and h.ejercicio_id = o.ejercicio_id)
           order by o.orden < p.orden, o.orden limit 1 -- primero los de más abajo, y después da la vuelta
         ) as otro
       from abierta
       join sesiones s on s.id = abierta.id
       join rutina_ejercicios p on p.rutina_dia_id = s.rutina_dia_id
       join ejercicios e on e.id = p.ejercicio_id
       where e.id = $2`,
      [socioId, ejercicioId],
    );
    if (rows.length === 0) return null;
    const { principal, secundarios, ...ejercicio } = rows[0];
    return {
      ...ejercicio,
      musculos: sumarMusculos([{ series: ejercicio.series.length, principal, secundarios }]),
      descanso: await descansoDe(db, ejercicio.sesion),
    };
  });
}

/** El descanso que corre en ese entrenamiento. Es null si ya avisó que estaba, si se pasó de largo o si el instructor no puso cuánto dura. */
export async function descansoDe(db: PoolClient, sesion: string | null): Promise<Descanso | null> {
  const { rows } = await db.query<Descanso>(
    `select u.ejercicio_id as ejercicio, u.numero, p.descanso_sugerido_seg as dura,
       floor(extract(epoch from u.registrada_en) * 1000)::float8 as desde, floor(extract(epoch from now()) * 1000)::float8 as ahora
     from (select * from series where sesion_id = $1 order by registrada_en desc limit 1) as u
     join sesiones s on s.id = u.sesion_id
     join rutina_ejercicios p on p.rutina_dia_id = s.rutina_dia_id and p.ejercicio_id = u.ejercicio_id
     where u.descanso_seg is null and now() <= u.registrada_en + make_interval(secs => p.descanso_sugerido_seg + $2)`,
    [sesion, TOPE_PASADO],
  );
  return rows[0] ?? null;
}

/** Abre un entrenamiento con ese día de su rutina. Si ya tenía uno abierto, sigue con ese. */
export async function empezarEntrenamiento(gimnasio: Gimnasio, socioId: string, diaId: string): Promise<{ id: string } | { error: 'no_existe' }> {
  if (!esId(diaId)) return { error: 'no_existe' };
  const { rows } = await comoSocio(gimnasio.id, socioId, (db) => db.query<{ id: string | null }>('select empezar_entrenamiento($1) as id', [diaId]));
  return rows[0].id ? { id: rows[0].id } : { error: 'no_existe' };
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
