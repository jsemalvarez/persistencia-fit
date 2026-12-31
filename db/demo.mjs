// Carga los datos ficticios. Se puede correr las veces que haga falta.
// Fuera de esta máquina va solo en stage. Ahí los correos llegan de verdad, así que todos salen de CORREO_DEMO: tucorreo@gmail.com pasa a ser tucorreo+martin@gmail.com.
import { conectarComoAdmin, esLocal } from './conexion.mjs';
import { cargarDemo } from './demo-datos.mjs';

const { DATABASE_URL_ADMIN: url, ETAPA, CORREO_DEMO = '' } = process.env;
const afuera = Boolean(url) && !esLocal(url);
if (afuera && ETAPA !== 'stage') throw new Error('Los datos ficticios se cargan solo en la base de esta máquina o en stage.');
if (afuera && !/^[^\s@+]+@[^\s@]+$/.test(CORREO_DEMO)) throw new Error('Falta CORREO_DEMO. Está explicado en .env.example.');
const correoDe = (usuario) => CORREO_DEMO.toLowerCase().replace('@', `+${usuario}@`);

const db = await conectarComoAdmin();
try {
  await db.query('begin');
  await cargarDemo(db, afuera ? correoDe : undefined);
  await db.query('commit');
  console.log(
    'Listo: Gimnasio Vértice con su admin, Carla, su instructor, Diego, y dos socios: Martín, con rutina y la cuota al día, y Lucía, sin rutina y con la cuota vencida.',
  );
} finally {
  await db.end();
}
