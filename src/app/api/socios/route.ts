import { CAMPOS_DEL_SOCIO, limpiarSocio, revisarSocio } from '@/comun/socio';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { crearSocio } from '@/servidor/socios';

/** { nombre, apellido, correo } → crea un socio. El correo puede ir vacío. Si es el de uno dado de baja, no lo crea y dice quién es. */
export const POST = conAdmin(async (pedido, { gimnasio, admin }) => {
  const datos = limpiarSocio(await leerTextos(pedido, ...CAMPOS_DEL_SOCIO));
  if (Object.keys(revisarSocio(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await crearSocio(gimnasio, admin.id, datos);
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado, 201);
});
