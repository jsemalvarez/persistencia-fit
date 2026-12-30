import type { Descanso } from '@/comun/entrenamiento';
import { type Musculo, type MusculoTrabajado, sumarMusculos } from '@/comun/musculos';
import type { Repeticiones } from '@/comun/texto';
import { comoSocio } from '@/servidor/base';
import { descansoDe } from '@/servidor/entrenamiento';
import type { Gimnasio } from '@/servidor/gimnasio';

export type Rutina = {
  dias: DiaDeRutina[]; // en el orden que puso el instructor
  toca: number; // cuál de esos días le toca
  hoy: number; // de 0 (lunes) a 6 (domingo)
  loDeHoy: string | null; // el entrenamiento que ya terminó hoy: si hay uno, el día que toca es para la próxima
  enCurso: EnCurso | null; // si está entrenando
};

export type EnCurso = {
  dia: number; // cuál de los días está haciendo
  hechas: number[]; // cuántas series lleva de cada ejercicio
  sigue: number | null; // con qué ejercicio sigue, o null si ya los hizo todos
  descanso: Descanso | null; // si está descansando
};

export type DiaDeRutina = {
  id: string;
  nombre: string;
  ejercicios: EjercicioDeRutina[]; // en el orden que puso el instructor
  musculos: MusculoTrabajado[]; // de más a menos series
  hecho: number | null; // qué día de esta semana lo hizo, de 0 (lunes) a 6 (domingo). Si fueron varios, el último
};

export type EjercicioDeRutina = {
  id: string; // en el catálogo: en un día, cada uno está una sola vez
  nombre: string;
  series: Repeticiones[]; // una por serie: pueden ser distintas entre sí
  musculos: MusculoTrabajado[]; // primero el principal
  movimiento: string | null; // cuál es su dibujo en movimiento, si tiene
  nota: string | null;
};

type Planificado = Omit<EjercicioDeRutina, 'musculos'> & { dia: string; principal: Musculo; secundarios: Musculo[] };

/**
 * La rutina que el socio usa hoy, o null si todavía no tiene.
 * Le toca el día que sigue al último que terminó: no depende del día de la semana, así que si faltó no se saltea ninguno.
 */
export function rutinaDelSocio(gimnasio: Gimnasio, socioId: string): Promise<Rutina | null> {
  return comoSocio(gimnasio.id, socioId, async (db) => {
    // Va primero: si la dejó abierta y se olvidó, la base la cierra acá, y ese día ya cuenta como hecho.
    const { rows: [{ sesion }] } = await db.query<{ sesion: string | null }>('select sesion_abierta() as sesion');
    const { rows: dias } = await db.query<{ id: string; nombre: string; hecho: number | null; esElUltimo: boolean }>(
      `select d.id, d.nombre,
         case when max(s.inicio) >= date_trunc('week', now() at time zone $2) at time zone $2
           then extract(isodow from max(s.inicio) at time zone $2)::int - 1
         end as hecho,
         coalesce(max(s.inicio) = max(max(s.inicio)) over (), false) as "esElUltimo"
       from rutina_dias d
       join rutinas r on r.id = d.rutina_id
       left join sesiones s on s.rutina_dia_id = d.id and s.fin is not null
       where r.socio_id = $1 and r.activa and d.orden is not null
       group by d.id
       order by d.orden`,
      [socioId, gimnasio.zonaHoraria],
    );
    if (dias.length === 0) return null;

    // Si está entrenando, ese día va como quedó hoy: el instructor puede haberle cambiado algo.
    const { rows: planificados } = await db.query<Planificado>(
      `select d.id as dia, e.id, e.nombre, e.movimiento, p.notas as nota,
         e.musculo_principal as principal, e.musculos_secundarios as secundarios,
         (
           select json_agg(json_build_object(
             'min', coalesce(s.reps_min, p.reps_min),
             'max', coalesce(s.reps_max, p.reps_max)
           ) order by n.numero)
           from generate_series(1, p.series_objetivo) as n (numero)
           left join rutina_series s on s.rutina_ejercicio_id = p.id and s.numero = n.numero
         ) as series
       from rutina_dias d
       left join sesiones a on a.id = $2 and a.rutina_dia_id = d.id
       join rutina_ejercicios p on p.rutina_dia_id = coalesce(a.plan_id, d.id)
       join ejercicios e on e.id = p.ejercicio_id
       where d.id = any($1)
       order by p.orden`,
      [dias.map(({ id }) => id), sesion],
    );
    // Acá cuenta cualquier entrenamiento, también una sesión libre.
    const { rows: [hoy] } = await db.query<{ hoy: number; loDeHoy: string | null }>(
      `select extract(isodow from now() at time zone $2)::int - 1 as hoy, (
         select id from sesiones
         where socio_id = $1 and fin is not null
           and (inicio at time zone $2)::date = (now() at time zone $2)::date
         order by inicio desc limit 1
       ) as "loDeHoy"`,
      [socioId, gimnasio.zonaHoraria],
    );
    const { rows: hechas } = await db.query<Hechas>(
      `select s.rutina_dia_id as dia, s.ejercicio_id as actual, h.ejercicio_id as ejercicio, count(h.id)::int as cuantas
       from sesiones s left join series h on h.sesion_id = s.id
       where s.id = $1
       group by s.id, h.ejercicio_id`,
      [sesion],
    );
    return {
      dias: dias.map(({ id, nombre, hecho }) => {
        const delDia = planificados.filter(({ dia }) => dia === id);
        return {
          id,
          nombre,
          ejercicios: delDia.map((ejercicio) => {
            const { id, nombre, series, movimiento, nota } = ejercicio;
            return { id, nombre, series, musculos: trabajan([ejercicio]), movimiento, nota };
          }),
          musculos: trabajan(delDia),
          hecho,
        };
      }),
      toca: (dias.findIndex(({ esElUltimo }) => esElUltimo) + 1) % dias.length,
      ...hoy,
      enCurso: porDondeVa(dias.findIndex(({ id }) => id === hechas[0]?.dia), planificados, hechas, await descansoDe(db, sesion)),
    };
  });
}

/** De qué ejercicio hizo series, y cuántas. Si todavía no hizo ninguna, es una fila sola, sin ejercicio. En todas va en cuál está. */
type Hechas = { dia: string; actual: string | null; ejercicio: string | null; cuantas: number };

/** Sigue con el ejercicio en el que está, si le faltan series. Si no, con el primero que no terminó, que puede ser uno que dejó para después. */
function porDondeVa(dia: number, planificados: Planificado[], hechas: Hechas[], descanso: Descanso | null): EnCurso | null {
  if (dia === -1) return null;
  const delDia = planificados.filter((ejercicio) => ejercicio.dia === hechas[0].dia);
  const lleva = delDia.map(({ id }) => hechas.find(({ ejercicio }) => ejercicio === id)?.cuantas ?? 0);
  const faltan = delDia.map(({ series }, i) => lleva[i] < series.length);
  const actual = delDia.findIndex(({ id }) => id === hechas[0].actual);
  const sigue = faltan[actual] ? actual : faltan.indexOf(true);
  return { dia, hechas: lleva, sigue: sigue === -1 ? null : sigue, descanso };
}

const trabajan = (ejercicios: Planificado[]) => sumarMusculos(ejercicios.map((ejercicio) => ({ ...ejercicio, series: ejercicio.series.length })));
