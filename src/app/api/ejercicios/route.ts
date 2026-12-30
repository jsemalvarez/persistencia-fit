import { leerEjercicio } from '@/comun/ejercicio';
import { conEquipo, responder } from '@/servidor/api';
import { guardarEjercicio } from '@/servidor/ejercicios';

/** { nombre, principal, secundarios } → suma un ejercicio propio del gimnasio. */
export const POST = conEquipo(async (pedido, { gimnasio, persona }) => {
  const leido = leerEjercicio(await pedido.json().catch(() => null));
  if ('errores' in leido) return responder({ error: 'datos' }, 400);
  const resultado = await guardarEjercicio(gimnasio, persona.id, leido.ejercicio);
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado, 201);
});
