import { conSocio, leerTextos, responder } from '@/servidor/api';
import { pasarAEjercicio } from '@/servidor/entrenamiento';

/** { ejercicio } → deja para después el que estaba haciendo y pasa a ese, que tiene que ser del mismo día. */
export const POST = conSocio(async (pedido, { gimnasio, socio }) => {
  const { ejercicio } = await leerTextos(pedido, 'ejercicio');
  const resultado = await pasarAEjercicio(gimnasio, socio.id, ejercicio);
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado);
});
