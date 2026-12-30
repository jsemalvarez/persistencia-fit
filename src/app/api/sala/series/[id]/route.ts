import { leerSerie } from '@/comun/entrenamiento';
import { conEquipo, leerDatos, responder } from '@/servidor/api';
import { corregirSerie } from '@/servidor/sala';

/** { reps, peso } → corrige una serie que marcó un socio. Queda guardado quién la corrigió. */
export const PUT = conEquipo(async (pedido, { gimnasio, persona }, { params }: { params: Promise<{ id: string }> }) => {
  const leida = leerSerie(await leerDatos(pedido));
  if ('errores' in leida) return responder({ error: 'datos' }, 400);
  const resultado = await corregirSerie(gimnasio, persona.id, (await params).id, leida.serie);
  return 'error' in resultado ? responder(resultado, 404) : responder(resultado);
});
