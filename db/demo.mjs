// Carga los datos ficticios. Se puede correr las veces que haga falta.
import { conectarComoAdmin, esLocal } from './conexion.mjs';
import { cargarDemo } from './demo-datos.mjs';

if (process.env.DATABASE_URL_ADMIN && !esLocal(process.env.DATABASE_URL_ADMIN)) {
  throw new Error('Los datos ficticios se cargan solo en la base de esta máquina.');
}

const db = await conectarComoAdmin();
try {
  await db.query('begin');
  await cargarDemo(db);
  await db.query('commit');
  console.log(
    'Listo: Gimnasio Vértice con su admin, Carla, su instructor, Diego, y dos socios: Martín, con rutina y la cuota al día, y Lucía, sin rutina y con la cuota vencida.',
  );
} finally {
  await db.end();
}
