import { APIError } from 'better-auth/api';
import type { PoolClient } from 'pg';
import { autenticacion, INTENTOS_CODIGO, MINUTOS_CODIGO, resumir } from '@/servidor/autenticacion';
import { base, enGimnasio } from '@/servidor/base';
import { mandarCodigo } from '@/servidor/correo';
import type { Gimnasio } from '@/servidor/gimnasio';

export type Socio = { id: string; nombre: string; color: string };
type Pedido = { espera: number } | { error: 'desconocido' | 'muchos' | 'envio' };

const ESPERA = 60; // segundos entre un código y el siguiente
const CODIGOS_POR_HORA = 5; // por socio
// Por conexión. Es alto porque en el gimnasio todos salen por el mismo wifi.
const CORREOS_DESCONOCIDOS_POR_HORA = 50;

/** Le manda un código al socio. Si le mandó uno hace menos de un minuto, sigue valiendo ese. */
export async function pedirCodigo(gimnasio: Gimnasio, correo: string, conexion: string): Promise<Pedido> {
  const deLaConexion = resumir(`conexion ${gimnasio.id} ${conexion}`);
  const delSocio = resumir(`codigo ${gimnasio.id} ${correo}`);

  const permiso = await enGimnasio(gimnasio.id, async (db) => {
    // Va antes de buscar el correo: si no, la respuesta igual diría quién es socio.
    if ((await ultimaHora(db, deLaConexion)).cantidad >= CORREOS_DESCONOCIDOS_POR_HORA) return { error: 'muchos' as const };
    if (!(await socioPorCorreo(db, correo))) {
      await anotar(db, deLaConexion);
      return { error: 'desconocido' as const };
    }
    await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [delSocio]); // dos toques seguidos, un solo correo
    const { cantidad, hace } = await ultimaHora(db, delSocio);
    if (hace !== null && hace < ESPERA) return { espera: ESPERA - hace };
    if (cantidad >= CODIGOS_POR_HORA) return { error: 'muchos' as const };
    return { intento: await anotar(db, delSocio) };
  });
  if (!('intento' in permiso)) return permiso;

  try {
    const codigo = await autenticacion.api.createVerificationOTP({ body: { email: correo, type: 'sign-in' } });
    await mandarCodigo({ para: correo, codigo, gimnasio: gimnasio.nombre, minutos: MINUTOS_CODIGO });
  } catch (error) {
    console.error('No se pudo mandar el código:', error);
    await base.query('delete from intentos where id = $1', [permiso.intento]); // para que pueda probar de nuevo ya
    return { error: 'envio' };
  }
  return { espera: ESPERA };
}

/** Revisa el código. Si está bien, devuelve las cookies de la sesión nueva. */
export async function entrar(gimnasio: Gimnasio, correo: string, codigo: string, cabeceras: Headers) {
  const socio = await enGimnasio(gimnasio.id, (db) => socioPorCorreo(db, correo));
  // Misma respuesta que con un código vencido, para no decir por acá quién es socio.
  if (!socio) return { error: 'vencido' as const };

  let sesion;
  try {
    sesion = await autenticacion.api.signInEmailOTP({
      body: { email: correo, otp: codigo, name: `${socio.nombre} ${socio.apellido}` },
      headers: cabeceras,
      returnHeaders: true,
    });
  } catch (error) {
    if (!(error instanceof APIError) || error.statusCode >= 500) throw error;
    return { error: (await quedaCodigo(correo)) ? ('mal' as const) : ('vencido' as const) };
  }

  // Manda el correo que tiene cargado el gimnasio: si se lo cambiaron de socio, el usuario pasa al nuevo.
  const usuario = sesion.response.user.id;
  await enGimnasio(gimnasio.id, async (db) => {
    await db.query('update socios set usuario_id = null where usuario_id = $1 and id <> $2', [usuario, socio.id]);
    await db.query('update socios set usuario_id = $1 where id = $2', [usuario, socio.id]);
  });
  return { cookies: sesion.headers.getSetCookie() };
}

/** El socio que ya entró en este gimnasio, o null. No renueva la sesión. */
export async function socioDeLaSesion(gimnasio: Gimnasio, cabeceras: Headers) {
  const sesion = await autenticacion.api.getSession({ headers: cabeceras, query: { disableRefresh: true } });
  return sesion && socioPorUsuario(gimnasio, sesion.user.id);
}

/** Lo mismo, pero corre el vencimiento de la sesión. Las cookies que devuelve hay que mandarlas en la respuesta. */
export async function renovarSesion(gimnasio: Gimnasio, cabeceras: Headers) {
  const { headers, response } = await autenticacion.api.getSession({ headers: cabeceras, returnHeaders: true });
  return { socio: response && (await socioPorUsuario(gimnasio, response.user.id)), cookies: headers.getSetCookie() };
}

function socioPorUsuario(gimnasio: Gimnasio, usuarioId: string) {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Socio>('select id, nombre, color from socios where usuario_id = $1', [usuarioId]);
    return rows[0] ?? null;
  });
}

async function socioPorCorreo(db: PoolClient, correo: string) {
  const { rows } = await db.query<{ id: string; nombre: string; apellido: string }>(
    'select id, nombre, apellido from socios where email = $1',
    [correo],
  );
  return rows[0] ?? null;
}

/** ¿Hay un código que todavía sirva? Better Auth lo guarda como "resumen:intentos usados". */
async function quedaCodigo(correo: string) {
  const { rows } = await base.query<{ value: string }>(
    `select "value" from usuario_codigos where "identifier" = $1 and "expiresAt" > now()`,
    [`sign-in-otp-${correo}`],
  );
  return rows.some(({ value }) => Number(value.split(':').at(-1)) < INTENTOS_CODIGO);
}

async function ultimaHora(db: PoolClient, clave: string) {
  const { rows } = await db.query<{ cantidad: number; hace: number | null }>(
    `select count(*)::int as cantidad, floor(extract(epoch from now() - max(en)))::int as hace
     from intentos where clave = $1 and en > now() - interval '1 hour'`,
    [clave],
  );
  return rows[0];
}

async function anotar(db: PoolClient, clave: string) {
  await db.query(`delete from intentos where en < now() - interval '1 day'`);
  const { rows } = await db.query<{ id: string }>('insert into intentos (clave) values ($1) returning id', [clave]);
  return rows[0].id;
}
