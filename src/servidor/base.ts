import { Pool, type PoolClient } from 'pg';
import { delEntorno } from '@/servidor/entorno';

// En desarrollo, Next vuelve a cargar los archivos al editarlos: así no quedan conexiones abiertas de más.
const memoria = globalThis as { base?: Pool };

export const base = (memoria.base ??= new Pool({ connectionString: delEntorno('DATABASE_URL'), max: 5 }));

/** Trabaja dentro de un gimnasio: la base muestra solo lo de ese. O se guarda todo, o nada. */
export async function enGimnasio<T>(gimnasioId: string, tarea: (db: PoolClient) => Promise<T>): Promise<T> {
  const db = await base.connect();
  try {
    await db.query('begin');
    await db.query(`select set_config('app.gimnasio_id', $1, true)`, [gimnasioId]);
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
