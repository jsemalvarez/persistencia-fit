import { leerEjercicio } from '@/comun/ejercicio';
import { conEquipo, responder } from '@/servidor/api';
import { guardarEjercicio } from '@/servidor/ejercicios';

const ESTADOS = { repetido: 409, no_existe: 404 };

/** { nombre, principal, secundarios } → corrige un ejercicio propio, en todas las rutinas que lo usan. Los comunes no se tocan. */
export const PUT = conEquipo(async (pedido, { gimnasio, persona }, { params }: { params: Promise<{ id: string }> }) => {
  const leido = leerEjercicio(await pedido.json().catch(() => null));
  if ('errores' in leido) return responder({ error: 'datos' }, 400);
  const resultado = await guardarEjercicio(gimnasio, persona.id, leido.ejercicio, (await params).id);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
