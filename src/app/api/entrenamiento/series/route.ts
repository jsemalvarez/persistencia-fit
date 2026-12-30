import { leerCual, leerSerie } from '@/comun/entrenamiento';
import { conSocio, leerDatos, responder } from '@/servidor/api';
import { deshacerSerie, guardarSerie } from '@/servidor/entrenamiento';

/** { ejercicio, numero, reps, peso } → guarda la serie que acaba de hacer, en el entrenamiento abierto. */
export const POST = conSocio(async (pedido, { gimnasio, socio }) => {
  const datos = await leerDatos(pedido);
  const { ejercicio, numero } = leerCual(datos);
  const leida = leerSerie(datos);
  if ('errores' in leida || numero === 0) return responder({ error: 'datos' }, 400);
  const resultado = await guardarSerie(gimnasio, socio.id, { ejercicio, numero, serie: leida.serie });
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado, 201);
});

/** { ejercicio, numero } → saca esa serie, que tiene que ser la última que hizo de ese ejercicio. */
export const DELETE = conSocio(async (pedido, { gimnasio, socio }) => {
  const { ejercicio, numero } = leerCual(await leerDatos(pedido));
  const resultado = await deshacerSerie(gimnasio, socio.id, ejercicio, numero);
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado);
});
