import { conSocio, leerTextos, responder } from '@/servidor/api';
import { elegirColor } from '@/servidor/perfil';

/** { color } → cambia el color de su app. Si no es uno de los que hay, responde "color". */
export const PUT = conSocio(async (pedido, { gimnasio, socio }) => {
  const { color } = await leerTextos(pedido, 'color');
  const resultado = await elegirColor(gimnasio, socio.id, color);
  return responder(resultado, 'error' in resultado ? 400 : 200);
});
