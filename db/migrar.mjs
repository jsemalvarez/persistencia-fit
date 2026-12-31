// Aplica en orden los archivos de db/migraciones que falten. Cada uno entra completo o no entra.
import { readdir, readFile } from 'node:fs/promises';
import { conectarComoAdmin } from './conexion.mjs';

const carpeta = new URL('./migraciones/', import.meta.url);
const db = await conectarComoAdmin();

try {
  await db.query('select pg_advisory_lock(5440)'); // para que no corran dos a la vez
  await db.query(await readFile(new URL('./cerrar-api.sql', import.meta.url), 'utf8')); // antes de crear nada
  await db.query(`create table if not exists migraciones (
    nombre text primary key,
    aplicada_en timestamptz not null default now()
  )`);
  await db.query('alter table migraciones enable row level security');

  const { rows } = await db.query('select nombre from migraciones');
  const aplicadas = new Set(rows.map((fila) => fila.nombre));
  const archivos = (await readdir(carpeta)).filter((archivo) => archivo.endsWith('.sql')).sort();

  for (const archivo of archivos.filter((nombre) => !aplicadas.has(nombre))) {
    const sql = await readFile(new URL(archivo, carpeta), 'utf8');
    try {
      await db.query('begin');
      await db.query(sql);
      await db.query('insert into migraciones (nombre) values ($1)', [archivo]);
      await db.query('commit');
    } catch (error) {
      await db.query('rollback');
      throw new Error(`Falló ${archivo}, no se aplicó nada de ese archivo: ${error.message}`, { cause: error });
    }
    console.log(`Aplicada: ${archivo}`);
  }

  // La contraseña con la que entra la app sale del .env, no de las migraciones.
  if (process.env.DATABASE_URL) {
    const { username, password } = new URL(process.env.DATABASE_URL);
    // En Supabase, el usuario lleva el proyecto atrás: persistencia_app.abcd
    if (username.split('.')[0] === 'persistencia_app' && password) {
      await db.query(`alter role persistencia_app login password ${db.escapeLiteral(decodeURIComponent(password))}`);
    }
  }
  console.log('La base está al día.');
} finally {
  await db.end();
}
