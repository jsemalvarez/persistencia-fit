// Agrega un super admin, o le cambia el nombre: npm run db:super-admin -- correo@ejemplo.com Nombre
import { conectarComoAdmin } from './conexion.mjs';

const [correo = '', ...nombre] = process.argv.slice(2);
if (!correo.includes('@') || nombre.length === 0) {
  console.error('Faltan datos. Se usa así: npm run db:super-admin -- correo@ejemplo.com Nombre');
  process.exit(1);
}

const db = await conectarComoAdmin();
try {
  await db.query(
    `insert into super_admins (email, nombre) values (lower(trim($1)), $2)
     on conflict (email) do update set nombre = excluded.nombre`,
    [correo, nombre.join(' ')],
  );
  console.log('Listo: ya puede entrar por admin.<dominio> con ese correo.');
} finally {
  await db.end();
}
