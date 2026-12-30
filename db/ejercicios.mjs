// Carga el catálogo común de ejercicios. Se puede correr las veces que haga falta.
import { conectarComoAdmin } from './conexion.mjs';
import { cargarEjercicios } from './ejercicios-datos.mjs';

const db = await conectarComoAdmin();
try {
  console.log(`Listo: ${Object.keys(await cargarEjercicios(db)).length} ejercicios en el catálogo común.`);
} finally {
  await db.end();
}
