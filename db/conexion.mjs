import pg from 'pg';

/** Conexión del dueño de la base. Es para los comandos de esta carpeta, nunca para la app. */
export async function conectarComoAdmin() {
  const url = process.env.DATABASE_URL_ADMIN;
  if (!url) throw new Error('Falta DATABASE_URL_ADMIN. Copiá .env.example como .env y completalo.');
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  return cliente;
}

export function esLocal(url) {
  return ['127.0.0.1', 'localhost'].includes(new URL(url).hostname);
}
