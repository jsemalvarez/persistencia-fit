import { conSocio, leerDatos, responder } from '@/servidor/api';
import { empezarEntrenamiento } from '@/servidor/entrenamiento';

const ESTADOS = { no_existe: 404, sin_entrada: 409 };

/**
 * { dia, igual } → empieza a entrenar con ese día de su rutina. Si ya tenía un entrenamiento abierto, sigue con ese.
 * Si hoy no mostró su pase responde "sin_entrada", para avisarle. Con igual en true, empieza lo mismo.
 */
export const POST = conSocio(async (pedido, { gimnasio, socio }) => {
  const { dia, igual } = await leerDatos(pedido);
  const resultado = await empezarEntrenamiento(gimnasio, socio.id, typeof dia === 'string' ? dia : '', igual === true);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado, 201);
});
