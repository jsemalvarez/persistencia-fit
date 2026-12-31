import pg from 'pg';
import { conexion } from '../src/servidor/conexion.mjs';

export { esLocal } from '../src/servidor/conexion.mjs';

/** Conexión del dueño de la base. Es para los comandos de esta carpeta, nunca para la app. */
export async function conectarComoAdmin() {
  const url = process.env.DATABASE_URL_ADMIN;
  if (!url) throw new Error('Falta DATABASE_URL_ADMIN. Copiá .env.example como .env y completalo.');
  const cliente = new pg.Client(conexion(url));
  await cliente.connect();
  return cliente;
}
