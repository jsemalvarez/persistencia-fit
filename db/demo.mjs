// Carga el gimnasio y los socios ficticios. Se puede correr las veces que haga falta.
import { conectarComoAdmin, esLocal } from './conexion.mjs';

if (process.env.DATABASE_URL_ADMIN && !esLocal(process.env.DATABASE_URL_ADMIN)) {
  throw new Error('Los datos ficticios se cargan solo en la base de esta máquina.');
}

// example.com está reservado para ejemplos: nunca le llega un correo a nadie.
const socios = [
  { nombre: 'Martín', apellido: 'Ferreyra', email: 'martin@example.com', fechaAlta: '2026-04-14', color: 'azul' },
  { nombre: 'Lucía', apellido: 'Paz', email: 'lucia@example.com', fechaAlta: '2026-09-01', color: 'violeta' },
];

const db = await conectarComoAdmin();
try {
  await db.query('begin');
  const { rows } = await db.query(
    `insert into gimnasios (nombre, slug) values ('Gimnasio Vértice', 'vertice')
     on conflict (slug) do update set nombre = excluded.nombre
     returning id`,
  );
  for (const socio of socios) {
    await db.query(
      `insert into socios (gimnasio_id, nombre, apellido, email, fecha_alta, color) values ($1, $2, $3, $4, $5, $6)
       on conflict (gimnasio_id, email) do update
       set nombre = excluded.nombre, apellido = excluded.apellido, fecha_alta = excluded.fecha_alta, color = excluded.color`,
      [rows[0].id, socio.nombre, socio.apellido, socio.email, socio.fechaAlta, socio.color],
    );
  }
  await db.query('commit');
  console.log(`Listo: Gimnasio Vértice con ${socios.length} socios ficticios.`);
} finally {
  await db.end();
}
