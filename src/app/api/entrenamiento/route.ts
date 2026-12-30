import { conSocio, leerTextos, responder } from '@/servidor/api';
import { empezarEntrenamiento } from '@/servidor/entrenamiento';

/** { dia } → empieza a entrenar con ese día de su rutina. Si ya tenía un entrenamiento abierto, sigue con ese. */
export const POST = conSocio(async (pedido, { gimnasio, socio }) => {
  const { dia } = await leerTextos(pedido, 'dia');
  const resultado = await empezarEntrenamiento(gimnasio, socio.id, dia);
  return 'error' in resultado ? responder(resultado, 404) : responder(resultado, 201);
});
