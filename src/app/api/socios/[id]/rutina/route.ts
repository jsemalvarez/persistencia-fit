import { leerRutina } from '@/comun/rutina';
import { conEquipo, responder } from '@/servidor/api';
import { cargarRutina, corregirRutina } from '@/servidor/armar-rutina';

const ESTADOS = { ejercicio: 409, no_existe: 404, otra_rutina: 409 };

type Contexto = { params: Promise<{ id: string }> };

/** { dias } → le carga una rutina al socio, y la que tenía deja de usarse. Cada día es un DiaPlanificado. */
export const POST = conEquipo(async (pedido, { gimnasio, persona }, { params }: Contexto) => {
  const datos = await pedido.json().catch(() => null);
  const leida = leerRutina(datos?.dias);
  if ('errores' in leida) return responder({ error: 'datos' }, 400);
  const resultado = await cargarRutina(gimnasio, persona.id, (await params).id, leida.dias);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado, 201);
});

/** { rutina, dias } → cambia los días de la rutina que el socio usa. rutina es su id: si ya tiene otra, no se toca nada. */
export const PUT = conEquipo(async (pedido, { gimnasio, persona }, { params }: Contexto) => {
  const datos = await pedido.json().catch(() => null);
  const leida = leerRutina(datos?.dias);
  if ('errores' in leida || typeof datos.rutina !== 'string') return responder({ error: 'datos' }, 400);
  const resultado = await corregirRutina(gimnasio, persona.id, (await params).id, datos.rutina, leida.dias);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
