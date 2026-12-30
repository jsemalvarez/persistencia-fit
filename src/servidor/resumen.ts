import type { SerieHecha } from '@/comun/entrenamiento';
import { type Musculo, type MusculoTrabajado, sumarMusculos } from '@/comun/musculos';
import { comoSocio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

/** Un entrenamiento terminado. Sale de lo que registró, no de lo que planificó el instructor. */
export type Resumen = {
  dia: string; // cómo se llama ese día de la rutina
  inicio: Date;
  esDeHoy: boolean;
  minutos: number; // desde "Empezar" hasta la última serie
  ejercicios: EjercicioHecho[]; // en el orden en que los hizo
};

export type EjercicioHecho = {
  id: string; // en el catálogo
  nombre: string;
  movimiento: string | null; // cuál es su dibujo, si tiene
  musculos: MusculoTrabajado[]; // primero el principal
  hechas: SerieHecha[];
};

/** Es null si ese entrenamiento no existe, no es de ese socio o todavía está abierto. */
export function resumenDelEntrenamiento(gimnasio: Gimnasio, socioId: string, sesion: string): Promise<Resumen | null> {
  if (!esId(sesion)) return Promise.resolve(null);
  return comoSocio(gimnasio.id, socioId, async (db) => {
    type Hecho = Omit<EjercicioHecho, 'musculos'> & { principal: Musculo; secundarios: Musculo[] };
    const { rows } = await db.query<Omit<Resumen, 'ejercicios'> & { ejercicios: Hecho[] }>(
      `select coalesce(d.nombre, 'Sesión libre') as dia, s.inicio,
         (s.fin at time zone $3)::date = (now() at time zone $3)::date as "esDeHoy",
         greatest(1, round(extract(epoch from s.fin - s.inicio) / 60))::int as minutos,
         coalesce((
           select json_agg(json_build_object(
             'id', e.id, 'nombre', e.nombre, 'movimiento', e.movimiento,
             'principal', e.musculo_principal, 'secundarios', e.musculos_secundarios, 'hechas', h.hechas
           ) order by h.desde)
           from (
             select ejercicio_id, min(registrada_en) as desde, json_agg(json_build_object('reps', reps, 'peso', peso_kg) order by numero) as hechas
             from series where sesion_id = s.id group by ejercicio_id
           ) as h
           join ejercicios e on e.id = h.ejercicio_id
         ), '[]') as ejercicios
       from sesiones s left join rutina_dias d on d.id = s.rutina_dia_id
       where s.id = $1 and s.socio_id = $2 and s.fin is not null`,
      [sesion, socioId, gimnasio.zonaHoraria],
    );
    if (rows.length === 0) return null;
    return {
      ...rows[0],
      ejercicios: rows[0].ejercicios.map(({ principal, secundarios, ...ejercicio }) => ({
        ...ejercicio,
        musculos: sumarMusculos([{ series: ejercicio.hechas.length, principal, secundarios }]),
      })),
    };
  });
}
