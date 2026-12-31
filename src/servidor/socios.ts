import type { DatosDelSocio } from '@/comun/socio';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Para el personal del gimnasio. Lo que ve cada socio de lo suyo está en rutina, cuota, semana y avisos.

export type Socio = { id: string; nombre: string; apellido: string; correo: string | null };
export type SocioDeLaLista = Socio & { conRutina: boolean };
export type DadoDeBaja = Socio & { desde: string; quien: string };

const COLUMNAS = 'id, nombre, apellido, email as correo';

/** Los socios del gimnasio, por apellido, y si ya tienen rutina. Los dados de baja no van. */
export function sociosDelGimnasio(gimnasio: Gimnasio): Promise<SocioDeLaLista[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<SocioDeLaLista>(
      `select ${COLUMNAS}, exists (select from rutinas r where r.socio_id = s.id and r.activa) as "conRutina"
       from socios s where baja_en is null order by apellido, nombre`,
    );
    return rows;
  });
}

/** Un socio del gimnasio, o null si no hay ninguno con ese id o está dado de baja. */
export async function socioDelGimnasio(gimnasio: Gimnasio, id: string): Promise<Socio | null> {
  if (!esId(id)) return null;
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Socio>(`select ${COLUMNAS} from socios where id = $1 and baja_en is null`, [id]);
    return rows[0] ?? null;
  });
}

/** Los dados de baja, primero los últimos, con el día y quién lo hizo. */
export function dadosDeBaja(gimnasio: Gimnasio): Promise<DadoDeBaja[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<DadoDeBaja>(
      `select s.id, s.nombre, s.apellido, s.email as correo, (s.baja_en at time zone $1)::date::text as desde, q.nombre as quien
       from socios s join staff q on q.id = s.baja_por
       order by s.baja_en desc`,
      [gimnasio.zonaHoraria],
    );
    return rows;
  });
}

export async function cuantosDadosDeBaja(gimnasio: Gimnasio): Promise<number> {
  const { rows } = await enGimnasio(gimnasio.id, (db) => db.query<{ cuantos: number }>('select count(*)::int as cuantos from socios where baja_en is not null'));
  return rows[0].cuantos;
}

const RECHAZOS = { socios_gimnasio_id_email_key: 'repetido' } as const;

export type DuenoDelCorreo = Pick<Socio, 'id' | 'nombre' | 'apellido'>;
type CorreoRepetido = { error: 'repetido' } | { error: 'de_baja'; detalle: DuenoDelCorreo };

/** Si el correo repetido es de uno dado de baja, dice quién es: como en Socios no aparece, "lo tiene otro" no se entendería. */
async function explicarRepetido<R extends object>(gimnasio: Gimnasio, correo: string, resultado: R): Promise<R | CorreoRepetido> {
  if (!('error' in resultado) || resultado.error !== 'repetido') return resultado;
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<DuenoDelCorreo>('select id, nombre, apellido from socios where email = $1 and baja_en is not null', [correo]),
  );
  return rows[0] ? { error: 'de_baja', detalle: rows[0] } : resultado;
}

/** Crea un socio, dado de alta hoy. Los datos tienen que venir limpios y revisados. */
export async function crearSocio(gimnasio: Gimnasio, adminId: string, { nombre, apellido, correo }: DatosDelSocio): Promise<{ id: string } | CorreoRepetido> {
  const resultado = await conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ id: string }>('select crear_socio($1, $2, $3) as id', [nombre, apellido, correo || null]);
      return rows[0];
    }),
  );
  return explicarRepetido(gimnasio, correo, resultado);
}

/** Corrige los datos de un socio. Si le cambia el correo, el socio tiene que volver a entrar con el nuevo. */
export async function editarSocio(
  gimnasio: Gimnasio,
  adminId: string,
  id: string,
  { nombre, apellido, correo }: DatosDelSocio,
): Promise<{ id: string } | { error: 'no_existe' } | CorreoRepetido> {
  if (!esId(id)) return { error: 'no_existe' };
  const resultado = await conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ encontrado: boolean }>('select editar_socio($1, $2, $3, $4) as encontrado', [id, nombre, apellido, correo || null]);
      return rows[0].encontrado ? { id } : { error: 'no_existe' as const };
    }),
  );
  return explicarRepetido(gimnasio, correo, resultado);
}

/** Lo da de alta otra vez, con todo lo que tenía. Devuelve si lo encontró. */
export async function darDeAlta(gimnasio: Gimnasio, adminId: string, id: string): Promise<boolean> {
  if (!esId(id)) return false;
  const { rows } = await comoStaff(gimnasio.id, adminId, (db) => db.query<{ encontrado: boolean }>('select dar_de_alta($1) as encontrado', [id]));
  return rows[0].encontrado;
}

/** Lo da de baja: deja de poder entrar en el momento y no aparece más. No borra nada de lo suyo. Devuelve si lo encontró. */
export async function darDeBaja(gimnasio: Gimnasio, adminId: string, id: string): Promise<boolean> {
  if (!esId(id)) return false;
  const { rows } = await comoStaff(gimnasio.id, adminId, (db) => db.query<{ encontrado: boolean }>('select dar_de_baja($1) as encontrado', [id]));
  return rows[0].encontrado;
}
