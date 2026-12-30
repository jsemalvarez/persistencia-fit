import { conSocio, responder } from '@/servidor/api';
import { terminarEntrenamiento } from '@/servidor/entrenamiento';

/** Cierra el entrenamiento abierto y devuelve { id }, para ver el resumen. Si ya estaba cerrado, o no hizo ninguna serie, el id es null. */
export const POST = conSocio(async (_pedido, { gimnasio, socio }) => {
  return responder(await terminarEntrenamiento(gimnasio, socio.id));
});
