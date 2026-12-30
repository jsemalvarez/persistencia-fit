import { CAMPOS_DEL_GIMNASIO, limpiarGimnasio, revisarGimnasio } from '@/comun/gimnasio';
import { conSuperAdmin, leerTextos, responder } from '@/servidor/api';
import { crearGimnasio } from '@/servidor/plataforma';

/** { nombre, direccion, adminNombre, adminApellido, adminCorreo } → crea el gimnasio con su admin. */
export const POST = conSuperAdmin(async (pedido, superAdmin) => {
  const datos = limpiarGimnasio(await leerTextos(pedido, ...CAMPOS_DEL_GIMNASIO));
  if (Object.keys(revisarGimnasio(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await crearGimnasio(superAdmin.id, datos);
  return 'error' in resultado ? responder(resultado, 409) : responder({ id: resultado.id, direccion: datos.direccion }, 201);
});
