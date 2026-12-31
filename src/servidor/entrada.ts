import { randomBytes } from 'node:crypto';
import type { Entrada } from '@/comun/entrada';
import { horaCorta } from '@/comun/fecha';
import { resumir } from '@/servidor/autenticacion';
import { comoDispositivo, comoStaff, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';
import { leerPase } from '@/servidor/pase';

// El equipo que queda en la puerta leyendo pases. Lo autoriza un admin y no entra a nada más: se reconoce por una clave
// que guarda su navegador, y no por la sesión de una persona, que ahí quedaría a mano de cualquiera.

const GALLETA = 'entrada';
const DIAS = 400; // lo máximo que la guarda un navegador. Vuelve a empezar cada vez que lee un pase

/** La cookie con la clave de este equipo. */
const guardar = (clave: string) =>
  `${GALLETA}=${clave}; Path=/; Max-Age=${DIAS * 24 * 60 * 60}; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

const claveDe = (cabeceras: Headers) => cabeceras.get('cookie')?.match(new RegExp(`(?:^|; )${GALLETA}=([\\w-]{43})(?:;|$)`))?.[1];

const cifrar = (gimnasio: Gimnasio, clave: string) => resumir(`entrada ${gimnasio.id} ${clave}`);

/** Autoriza el equipo desde el que se pide. Devuelve la cookie que lo reconoce de ahí en más. */
export async function autorizarEntrada(gimnasio: Gimnasio, adminId: string): Promise<string> {
  const clave = randomBytes(32).toString('base64url');
  await comoStaff(gimnasio.id, adminId, (db) => db.query('select autorizar_entrada($1)', [cifrar(gimnasio, clave)]));
  return guardar(clave);
}

/** Desde qué entrada viene el pedido, o null si ese equipo no lo es, o ya no. La cookie hay que mandarla para que no se venza. */
export async function entradaDelPedido(gimnasio: Gimnasio, cabeceras: Headers): Promise<{ id: string; cookie: string } | null> {
  const clave = claveDe(cabeceras);
  if (!clave) return null;
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<{ id: string }>(`select id from dispositivos where clave = $1 and tipo = 'entrada' and quitado_en is null`, [cifrar(gimnasio, clave)]),
  );
  return rows[0] ? { id: rows[0].id, cookie: guardar(clave) } : null;
}

export type EntradaAutorizada = { id: string; desde: string; hora: string; quien: string };

/** Los equipos que hoy pueden leer pases, y quién autorizó a cada uno. */
export async function entradasDelGimnasio(gimnasio: Gimnasio): Promise<EntradaAutorizada[]> {
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<{ id: string; desde: string; creado: Date; quien: string }>(
      `select d.id, (d.creado_en at time zone $1)::date::text as desde, d.creado_en as creado, s.nombre as quien
       from dispositivos d join staff s on s.id = d.autorizado_por
       where d.tipo = 'entrada' and d.quitado_en is null
       order by d.creado_en`,
      [gimnasio.zonaHoraria],
    ),
  );
  return rows.map(({ creado, ...entrada }) => ({ ...entrada, hora: horaCorta(creado, gimnasio.zonaHoraria) }));
}

/** Ese equipo deja de leer pases al instante. Devuelve si lo encontró. */
export async function quitarEntrada(gimnasio: Gimnasio, adminId: string, id: string): Promise<boolean> {
  if (!esId(id)) return false;
  const { rows } = await comoStaff(gimnasio.id, adminId, (db) => db.query<{ pudo: boolean }>('select quitar_dispositivo($1) as pudo', [id]));
  return rows[0].pudo;
}

/** Anota que entró el dueño de un pase. Si lo muestra otra vez al rato, es la misma visita. Es null si el pase no sirve. */
export async function registrarIngreso(gimnasio: Gimnasio, entradaId: string, codigo: string): Promise<Entrada | null> {
  const socio = leerPase(gimnasio, codigo);
  if (!socio) return null;
  const { rows } = await comoDispositivo(gimnasio.id, entradaId, (db) =>
    db.query<Omit<Entrada, 'hora'> & { entro: Date }>(
      `select r.ingreso, r.entro, r.nuevo, s.nombre, s.color
       from registrar_ingreso($1) r join socios s on s.id = $1
       where r.ingreso is not null`,
      [socio],
    ),
  );
  if (!rows[0]) return null;
  const { entro, ...entrada } = rows[0];
  return { ...entrada, hora: horaCorta(entro, gimnasio.zonaHoraria) };
}
