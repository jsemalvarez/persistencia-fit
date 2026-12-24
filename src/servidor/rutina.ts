import type { Musculo, MusculoTrabajado } from '@/comun/musculos';
import { enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

export type DiaQueToca = {
  nombre: string;
  ejercicios: number;
  musculos: MusculoTrabajado[]; // de más a menos series
  yaEntrenoHoy: boolean; // si ya entrenó, este día es para la próxima
};

/**
 * El día de la rutina que le toca al socio, o null si todavía no tiene rutina.
 * Es el que sigue al último que terminó: no depende del día de la semana, así que si faltó no se saltea ninguno.
 */
export function diaQueToca(gimnasio: Gimnasio, socioId: string): Promise<DiaQueToca | null> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<{ id: string; nombre: string; yaEntrenoHoy: boolean }>(
      `with dias as (
         select d.id, d.orden, d.nombre
         from rutina_dias d join rutinas r on r.id = d.rutina_id
         where r.socio_id = $1 and r.activa
       ), ultimo as (
         select d.orden
         from sesiones s join dias d on d.id = s.rutina_dia_id
         where s.socio_id = $1 and s.fin is not null
         order by s.inicio desc limit 1
       )
       select id, nombre, exists (
         select from sesiones
         where socio_id = $1 and fin is not null
           and (inicio at time zone $2)::date = (now() at time zone $2)::date
       ) as "yaEntrenoHoy"
       from dias
       order by orden > coalesce((select orden from ultimo), 0) desc, orden
       limit 1`,
      [socioId, gimnasio.zonaHoraria],
    );
    if (rows.length === 0) return null;

    const { id, ...dia } = rows[0];
    const { rows: planificados } = await db.query<{ series: number; principal: Musculo; secundarios: Musculo[] }>(
      `select p.series_objetivo as series, e.musculo_principal as principal, e.musculos_secundarios as secundarios
       from rutina_ejercicios p join ejercicios e on e.id = p.ejercicio_id
       where p.rutina_dia_id = $1
       order by p.orden`,
      [id],
    );
    return { ...dia, ejercicios: planificados.length, musculos: sumarMusculos(planificados) };
  });
}

/** Las series suman solo al músculo principal. */
function sumarMusculos(ejercicios: { series: number; principal: Musculo; secundarios: Musculo[] }[]): MusculoTrabajado[] {
  const suma = new Map<Musculo, number>();
  for (const { series, principal, secundarios } of ejercicios) {
    suma.set(principal, (suma.get(principal) ?? 0) + series);
    for (const musculo of secundarios) suma.set(musculo, suma.get(musculo) ?? 0);
  }
  return [...suma].map(([musculo, series]) => ({ musculo, series })).sort((a, b) => b.series - a.series);
}
