import { texto } from '@/comun/campos';
import { leerCarga, leerCual } from '@/comun/entrenamiento';
import { conEquipo, leerDatos, responder } from '@/servidor/api';
import { ajustarCarga } from '@/servidor/sala';

/** { sesion, ejercicio, numero, peso, siempre } → la carga de las series que le faltan. numero es la que seguía al abrir. */
export const PUT = conEquipo(async (pedido, { gimnasio, persona }) => {
  const datos = await leerDatos(pedido);
  const { ejercicio, numero } = leerCual(datos);
  const leida = leerCarga(datos.peso);
  if ('error' in leida || numero === 0) return responder({ error: 'datos' }, 400);
  const cual = { sesion: texto(datos.sesion), ejercicio, siempre: datos.siempre === true };
  const resultado = await ajustarCarga(gimnasio, persona.id, cual, numero, leida.peso);
  return 'error' in resultado ? responder(resultado, resultado.error === 'no_existe' ? 404 : 409) : responder(resultado);
});
