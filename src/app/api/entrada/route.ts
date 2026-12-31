import { conEntrada, leerTextos, responder } from '@/servidor/api';
import { registrarIngreso } from '@/servidor/entrada';

/** { codigo } → lo que se leyó del QR de un pase. Anota que esa persona entró y devuelve cómo saludarla. */
export const POST = conEntrada(async (pedido, { gimnasio, entrada }) => {
  const { codigo } = await leerTextos(pedido, 'codigo');
  const resultado = await registrarIngreso(gimnasio, entrada.id, codigo);
  return resultado ? responder(resultado, 200, [entrada.cookie]) : responder({ error: 'pase' }, 400);
});
