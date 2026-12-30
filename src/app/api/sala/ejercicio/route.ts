import { texto } from '@/comun/campos';
import { conEquipo, leerDatos, responder } from '@/servidor/api';
import { cambiarEjercicio, reemplazosDe } from '@/servidor/sala';

/** ?sesion=&ejercicio= → por cuáles se le puede cambiar. */
export const GET = conEquipo(async (pedido, { gimnasio }) => {
  const { searchParams } = new URL(pedido.url);
  const reemplazos = await reemplazosDe(gimnasio, searchParams.get('sesion') ?? '', searchParams.get('ejercicio') ?? '');
  return reemplazos ? responder(reemplazos) : responder({ error: 'no_existe' }, 404);
});

/** { sesion, ejercicio, nuevo, siempre } → le pone el nuevo en lugar de ese, en las series que le faltan. */
export const PUT = conEquipo(async (pedido, { gimnasio, persona }) => {
  const datos = await leerDatos(pedido);
  const cual = { sesion: texto(datos.sesion), ejercicio: texto(datos.ejercicio), siempre: datos.siempre === true };
  const resultado = await cambiarEjercicio(gimnasio, persona.id, cual, texto(datos.nuevo));
  return 'error' in resultado ? responder(resultado, resultado.error === 'no_existe' ? 404 : 409) : responder(resultado);
});
