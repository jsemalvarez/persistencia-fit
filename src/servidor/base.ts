import { DatabaseError, Pool, type PoolClient } from 'pg';
import { delEntorno } from '@/servidor/entorno';
import { conexion } from './conexion.mjs';

// En desarrollo, Next vuelve a cargar los archivos al editarlos: así no quedan conexiones abiertas de más.
const memoria = globalThis as { base?: Pool };

export const base = (memoria.base ??= new Pool({ ...conexion(delEntorno('DATABASE_URL')), max: 5 }));

// Si la base corta una conexión que no se estaba usando, se abre otra cuando haga falta. Sin esto, se caería la app entera.
if (!base.listenerCount('error')) base.on('error', (error) => console.error('Se cortó una conexión con la base:', error.message));

type Tarea<T> = (db: PoolClient) => Promise<T>;

/** O se guarda todo, o nada. */
export async function transaccion<T>(tarea: Tarea<T>): Promise<T> {
  const db = await base.connect();
  try {
    await db.query('begin');
    const resultado = await tarea(db);
    await db.query('commit');
    return resultado;
  } catch (error) {
    await db.query('rollback');
    throw error;
  } finally {
    db.release();
  }
}

/** Trabaja dentro de un gimnasio: la base muestra solo lo de ese. */
export const enGimnasio = <T>(gimnasioId: string, tarea: Tarea<T>) => indicando({ 'app.gimnasio_id': gimnasioId }, tarea);

/** Lo mismo, pero como alguien del personal: hace falta para lo que solo puede hacer el admin. */
export const comoStaff = <T>(gimnasioId: string, staffId: string, tarea: Tarea<T>) =>
  indicando({ 'app.gimnasio_id': gimnasioId, 'app.staff_id': staffId }, tarea);

/** Lo mismo, como un socio: hace falta para lo que es solo suyo, como su entrenamiento. */
export const comoSocio = <T>(gimnasioId: string, socioId: string, tarea: Tarea<T>) =>
  indicando({ 'app.gimnasio_id': gimnasioId, 'app.socio_id': socioId }, tarea);

/** Lo mismo, como un equipo del gimnasio que no es de nadie: la entrada. */
export const comoDispositivo = <T>(gimnasioId: string, dispositivoId: string, tarea: Tarea<T>) =>
  indicando({ 'app.gimnasio_id': gimnasioId, 'app.dispositivo_id': dispositivoId }, tarea);

/** Trabaja como un super admin, fuera de los gimnasios. */
export const comoSuperAdmin = <T>(superAdminId: string, tarea: Tarea<T>) => indicando({ 'app.super_admin_id': superAdminId }, tarea);

const indicando = <T>(datos: Record<string, string>, tarea: Tarea<T>) =>
  transaccion(async (db) => {
    for (const [dato, valor] of Object.entries(datos)) await db.query('select set_config($1, $2, true)', [dato, valor]);
    return tarea(db);
  });

/** Lo que la base rechaza y se le puede explicar a quien lo pidió: de la regla que no se cumplió, al motivo que se devuelve. */
export async function conRechazos<T, E extends string>(motivos: Record<string, E>, guardar: () => Promise<T>): Promise<T | { error: E }> {
  try {
    return await guardar();
  } catch (error) {
    const regla = error instanceof DatabaseError ? (error.constraint ?? '') : '';
    if (Object.hasOwn(motivos, regla)) return { error: motivos[regla] };
    throw error;
  }
}

/** Si el texto puede ser el id de una fila. Los que llegan en una dirección pueden decir cualquier cosa. */
export const esId = (texto: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(texto);
