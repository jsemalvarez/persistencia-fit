import { APIError } from 'better-auth/api';
import type { PoolClient } from 'pg';
import { autenticacion, INTENTOS_CODIGO, MINUTOS_CODIGO, resumir } from '@/servidor/autenticacion';
import { base } from '@/servidor/base';
import { mandarCodigo } from '@/servidor/correo';
import { enlazar, estaDeBaja, nombrePorCorreo, personaPorUsuario, type Puerta } from '@/servidor/puertas';

type Pedido = { espera: number } | { error: 'desconocido' | 'baja' | 'muchos' | 'envio' };

const ESPERA = 60; // segundos entre un código y el siguiente
const CODIGOS_POR_HORA = 5; // por persona

const claveDe = (puerta: Puerta, correo: string) => resumir(`codigo ${puerta.id} ${correo}`);

/** Le manda un código a quien puede entrar por esa puerta. Si le mandó uno hace menos de un minuto y no lo usó, sigue valiendo ese. */
export async function pedirCodigo(puerta: Puerta, correo: string, conexion: string): Promise<Pedido> {
  const deLaConexion = resumir(`conexion ${puerta.id} ${conexion}`);
  const deLaPersona = claveDe(puerta, correo);

  const permiso = await puerta.trabajar(async (db) => {
    // Va antes de buscar el correo: si no, la respuesta igual diría quién puede entrar.
    if ((await ultimaHora(db, deLaConexion)).cantidad >= puerta.correosDesconocidosPorHora) return { error: 'muchos' as const };
    if (!(await nombrePorCorreo(db, puerta, correo))) {
      await anotar(db, deLaConexion);
      return { error: (await estaDeBaja(db, puerta, correo)) ? ('baja' as const) : ('desconocido' as const) };
    }
    await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [deLaPersona]); // dos toques seguidos, un solo correo
    const { cantidad, hace } = await ultimaHora(db, deLaPersona);
    if (hace !== null && hace < ESPERA) return { espera: ESPERA - hace };
    if (cantidad >= CODIGOS_POR_HORA) return { error: 'muchos' as const };
    return { intento: await anotar(db, deLaPersona) };
  });
  if (!('intento' in permiso)) return permiso;

  try {
    const codigo = await autenticacion.api.createVerificationOTP({ body: { email: correo, type: 'sign-in' } });
    await mandarCodigo({ para: correo, codigo, firma: puerta.nombre, minutos: MINUTOS_CODIGO });
  } catch (error) {
    console.error('No se pudo mandar el código:', error);
    await base.query('delete from intentos where id = $1', [permiso.intento]); // para que pueda probar de nuevo ya
    return { error: 'envio' };
  }
  return { espera: ESPERA };
}

/** Revisa el código. Si está bien, devuelve las cookies de la sesión nueva. */
export async function entrar(puerta: Puerta, correo: string, codigo: string, cabeceras: Headers) {
  const nombre = await puerta.trabajar((db) => nombrePorCorreo(db, puerta, correo));
  // Misma respuesta que con un código vencido, para no decir por acá quién puede entrar.
  if (!nombre) return { error: 'vencido' as const };

  let sesion;
  try {
    sesion = await autenticacion.api.signInEmailOTP({
      body: { email: correo, otp: codigo, name: nombre },
      headers: cabeceras,
      returnHeaders: true,
    });
  } catch (error) {
    if (!(error instanceof APIError) || error.statusCode >= 500) throw error;
    return { error: (await quedaCodigo(correo)) ? ('mal' as const) : ('vencido' as const) };
  }

  await puerta.trabajar(async (db) => {
    await enlazar(db, puerta, correo, sesion.response.user.id);
    await dejarDeEsperar(db, claveDe(puerta, correo));
  });
  return { cookies: sesion.headers.getSetCookie() };
}

/** Quien ya entró por esta puerta, o null. No renueva la sesión. */
export async function personaDeLaSesion(puerta: Puerta, cabeceras: Headers) {
  const sesion = await autenticacion.api.getSession({ headers: cabeceras, query: { disableRefresh: true } });
  return sesion && puerta.trabajar((db) => personaPorUsuario(db, puerta, sesion.user.id));
}

/** Lo mismo, pero corre el vencimiento de la sesión. Las cookies que devuelve hay que mandarlas en la respuesta. */
export async function renovarSesion(puerta: Puerta, cabeceras: Headers) {
  const { headers, response } = await autenticacion.api.getSession({ headers: cabeceras, returnHeaders: true });
  const persona = response && (await puerta.trabajar((db) => personaPorUsuario(db, puerta, response.user.id)));
  return { persona, cookies: headers.getSetCookie() };
}

/** Corta la sesión en la base. Las cookies que devuelve la borran del navegador. */
export async function cerrarSesion(cabeceras: Headers) {
  const { headers } = await autenticacion.api.signOut({ headers: cabeceras, returnHeaders: true });
  return headers.getSetCookie();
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

/** Ya usó el código: si sale y quiere volver a entrar, no tiene que esperar para pedir otro. El pedido queda un minuto más atrás, así sigue contando para el tope. */
async function dejarDeEsperar(db: PoolClient, clave: string) {
  await db.query(
    `with ultimo as (delete from intentos where clave = $1 and en > now() - make_interval(secs => $2) returning clave, en)
     insert into intentos (clave, en) select clave, en - make_interval(secs => $2) from ultimo`,
    [clave, ESPERA],
  );
}

async function anotar(db: PoolClient, clave: string) {
  await db.query(`delete from intentos where en < now() - interval '1 day'`);
  const { rows } = await db.query<{ id: string }>('insert into intentos (clave) values ($1) returning id', [clave]);
  return rows[0].id;
}
