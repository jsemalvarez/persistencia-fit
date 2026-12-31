// Lo que comparten las pruebas del servidor: dos gimnasios propios, un socio nuevo en cada prueba y la limpieza del final.
import { randomBytes } from 'node:crypto';
import { after, beforeEach } from 'node:test';
import { conectarComoAdmin, esLocal } from '../db/conexion.mjs';

if (!esLocal(process.env.DATABASE_URL_ADMIN ?? '') || !esLocal(process.env.DATABASE_URL ?? '')) {
  throw new Error('Las pruebas corren solo en la base de esta máquina.');
}

const { base } = await import('@/servidor/base');

// Una zona bien distinta de la del servidor: si alguna cuenta la ignora, se nota.
export const ZONA = 'Pacific/Kiritimati';
// Se prepara acá y no en un before(), así ya está listo cuando lo importa cada archivo de pruebas.
export const db = await conectarComoAdmin();
const marca = randomBytes(4).toString('hex');
export const gimnasio = await nuevoGimnasio(`prueba-${marca}-a`);
export const otro = await nuevoGimnasio(`prueba-${marca}-b`);
export let socio;

/** El día de hoy en el gimnasio, más o menos esos días: '2026-12-24' */
export const dia = (dias) => new Date(Date.parse(hoy) + dias * 86_400_000).toISOString().slice(0, 10);
const { hoy } = (await db.query('select (now() at time zone $1)::date::text as hoy', [ZONA])).rows[0];

export async function agregar(tabla, datos) {
  const columnas = Object.keys(datos);
  const { rows } = await db.query(
    `insert into ${tabla} (${columnas.join(', ')}) values (${columnas.map((_, i) => `$${i + 1}`).join(', ')}) returning id`,
    Object.values(datos),
  );
  return rows[0].id;
}

async function nuevoGimnasio(slug) {
  return { id: await agregar('gimnasios', { nombre: slug, slug, zona_horaria: ZONA }), nombre: slug, zonaHoraria: ZONA };
}

beforeEach(async () => {
  socio = await agregar('socios', { gimnasio_id: gimnasio.id, nombre: 'Ana', apellido: 'Prueba', fecha_alta: '2026-01-01' });
});

/** Lo que cada archivo tiene que borrar por su cuenta, antes de que se cierre la conexión. */
export const alTerminar = [];
after(async () => {
  for (const borrar of alTerminar) await borrar();
  const ids = [gimnasio.id, otro.id];
  for (const tabla of ['avisos', 'ingresos', 'sesiones', 'rutinas', 'ejercicios', 'pagos', 'suscripciones', 'planes', 'socios', 'dispositivos', 'staff']) {
    await db.query(`delete from ${tabla} where gimnasio_id = any($1)`, [ids]);
  }
  await db.query('delete from gimnasios where id = any($1)', [ids]);
  await db.end();
  await base.end();
});
