import { timingSafeEqual } from 'node:crypto';
import type { Pase, PaseALaVista } from '@/comun/pase';
import { resumir } from '@/servidor/autenticacion';
import { enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

const TURNO = 30_000; // cada cuánto cambia
const SOCIO = 16;
const DATOS = SOCIO + 4; // y el número de turno
const FIRMA = 10;

/**
 * El pase con el que un socio entra a su gimnasio. Cambia cada 30 segundos, para que no sirva una captura.
 * No se guarda en ningún lado: dice de quién es y de qué turno, con una firma que solo puede hacer el servidor.
 */
export function paseDelSocio(gimnasio: Gimnasio, socioId: string, ahora = Date.now()): Pase {
  const datos = Buffer.alloc(DATOS);
  datos.write(socioId.replaceAll('-', ''), 'hex');
  datos.writeUInt32BE(turnoDe(ahora), SOCIO);
  const cambia = TURNO - (ahora % TURNO);
  return { codigo: Buffer.concat([datos, firmar(gimnasio, datos)]).toString('base64url'), cambia, vence: cambia + TURNO };
}

/** Lo que necesita la pantalla del pase: el que vale ahora, y cuál fue su último ingreso. */
export async function mostrarPase(gimnasio: Gimnasio, socioId: string): Promise<PaseALaVista> {
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<{ id: string }>('select id from ingresos where socio_id = $1 order by entro_en desc limit 1', [socioId]),
  );
  return { ...paseDelSocio(gimnasio, socioId), ingreso: rows[0]?.id ?? null };
}

/** De quién es un pase, o null si no es de este gimnasio, no lo hicimos nosotros o ya venció. Vale también el del turno anterior: pudo cambiar justo al leerlo. */
export function leerPase(gimnasio: Gimnasio, codigo: string, ahora = Date.now()): string | null {
  const pase = Buffer.from(codigo, 'base64url');
  if (pase.length !== DATOS + FIRMA) return null;
  const datos = pase.subarray(0, DATOS);
  if (!timingSafeEqual(pase.subarray(DATOS), firmar(gimnasio, datos))) return null;
  const atraso = turnoDe(ahora) - datos.readUInt32BE(SOCIO);
  if (atraso !== 0 && atraso !== 1) return null;
  return datos.toString('hex', 0, SOCIO).replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}

const turnoDe = (hora: number) => Math.floor(hora / TURNO);

const firmar = (gimnasio: Gimnasio, datos: Buffer) =>
  Buffer.from(resumir(`pase ${gimnasio.id} ${datos.toString('hex')}`), 'base64url').subarray(0, FIRMA);
