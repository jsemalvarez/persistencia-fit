import { CAMPOS_DEL_EQUIPO, limpiarEquipo, revisarEquipo } from '@/comun/equipo';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { sumarAlEquipo } from '@/servidor/equipo';

/** { nombre, apellido, correo, rol } → suma a alguien al equipo del gimnasio. */
export const POST = conAdmin(async (pedido, { gimnasio, admin }) => {
  const datos = limpiarEquipo(await leerTextos(pedido, ...CAMPOS_DEL_EQUIPO));
  if (Object.keys(revisarEquipo(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await sumarAlEquipo(gimnasio, admin.id, datos);
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado, 201);
});
