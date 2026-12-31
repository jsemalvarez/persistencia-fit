import { esCorreo, limpiarCorreo } from '@/comun/correo';
import { conexionDe, conPuerta, leerTextos, responder } from '@/servidor/api';
import { pedirCodigo } from '@/servidor/ingreso';

const ESTADOS = { desconocido: 404, baja: 403, muchos: 429, envio: 502 };

/** { correo } → manda el código y dice cuántos segundos faltan para poder pedir otro. */
export const POST = conPuerta(async (pedido, puerta) => {
  const correo = limpiarCorreo((await leerTextos(pedido, 'correo')).correo);
  if (!esCorreo(correo)) return responder({ error: 'incompleto' }, 400);
  const resultado = await pedirCodigo(puerta, correo, conexionDe(pedido));
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
