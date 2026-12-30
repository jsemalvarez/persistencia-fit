import type { Musculo } from '@/comun/musculos';
import type { DiaPlanificado } from '@/comun/rutina';
import type { Repeticiones } from '@/comun/texto';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Para el equipo del gimnasio, que arma las rutinas. Lo que ve el socio de la suya está en rutina.

export type RutinaCargada = {
  id: string;
  desde: string;
  dias: {
    nombre: string;
    ejercicios: {
      id: string; // en el catálogo
      nombre: string;
      principal: Musculo;
      secundarios: Musculo[];
      series: (Repeticiones & { peso: number | null })[]; // una por serie: pueden ser distintas entre sí
      descanso: number | null; // en segundos
      nota: string | null;
    }[];
  }[];
};

/** La rutina que usa hoy el socio, con todo lo planificado, o null si todavía no tiene. */
export function rutinaCargada(gimnasio: Gimnasio, socioId: string): Promise<RutinaCargada | null> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<RutinaCargada>(
      `select r.id, r.desde::text, (
         select json_agg(json_build_object('nombre', d.nombre, 'ejercicios', coalesce((
           select json_agg(json_build_object(
             'id', e.id, 'nombre', e.nombre, 'principal', e.musculo_principal, 'secundarios', e.musculos_secundarios,
             'descanso', p.descanso_sugerido_seg, 'nota', p.notas, 'series', (
               select json_agg(json_build_object(
                 'min', coalesce(s.reps_min, p.reps_min),
                 'max', coalesce(s.reps_max, p.reps_max),
                 'peso', coalesce(s.peso_sugerido_kg, p.peso_sugerido_kg)
               ) order by n.numero)
               from generate_series(1, p.series_objetivo) as n (numero)
               left join rutina_series s on s.rutina_ejercicio_id = p.id and s.numero = n.numero
             )
           ) order by p.orden)
           from rutina_ejercicios p join ejercicios e on e.id = p.ejercicio_id
           where p.rutina_dia_id = d.id
         ), '[]')) order by d.orden)
         from rutina_dias d where d.rutina_id = r.id and d.orden is not null
       ) as dias
       from rutinas r where r.socio_id = $1 and r.activa`,
      [socioId],
    );
    return rows[0]?.dias ? rows[0] : null;
  });
}

const RECHAZOS = { rutina_ejercicios_ejercicio_id_fkey: 'ejercicio', ejercicio_ajeno: 'ejercicio' } as const;

/** Carga la rutina de un socio desde hoy. La que tenía queda guardada, sin usar. Los días tienen que venir de leerRutina. */
export async function cargarRutina(
  gimnasio: Gimnasio,
  staffId: string,
  socioId: string,
  dias: DiaPlanificado[],
): Promise<{ id: string } | { error: 'ejercicio' | 'no_existe' }> {
  if (!esId(socioId)) return { error: 'no_existe' };
  if (!conIds(dias)) return { error: 'ejercicio' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, staffId, async (db) => {
      const { rows } = await db.query<{ id: string | null }>('select cargar_rutina($1, $2) as id', [socioId, JSON.stringify(dias)]);
      return rows[0].id ? { id: rows[0].id } : { error: 'no_existe' as const };
    }),
  );
}

/**
 * Cambia los días de la rutina que usa el socio. Sigue siendo la misma: no pierde qué días ya hizo ni cuál le toca.
 * Si mientras tanto le cargaron otra, no toca nada. Los días tienen que venir de leerRutina.
 */
export async function corregirRutina(
  gimnasio: Gimnasio,
  staffId: string,
  socioId: string,
  rutinaId: string,
  dias: DiaPlanificado[],
): Promise<{ id: string } | { error: 'ejercicio' | 'otra_rutina' }> {
  if (!esId(socioId) || !esId(rutinaId)) return { error: 'otra_rutina' };
  if (!conIds(dias)) return { error: 'ejercicio' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, staffId, async (db) => {
      const { rows } = await db.query<{ pudo: boolean }>('select corregir_rutina($1, $2, $3) as pudo', [socioId, rutinaId, JSON.stringify(dias)]);
      return rows[0].pudo ? { id: rutinaId } : { error: 'otra_rutina' as const };
    }),
  );
}

const conIds = (dias: DiaPlanificado[]) => dias.every(({ ejercicios }) => ejercicios.every(({ ejercicio }) => esId(ejercicio)));
