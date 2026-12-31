import { CAMPOS_DEL_SOCIO, limpiarSocio, revisarSocio } from '@/comun/socio';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { editarSocio } from '@/servidor/socios';

const ESTADOS = { repetido: 409, de_baja: 409, no_existe: 404 };

/** { nombre, apellido, correo } → reemplaza los datos del socio. */
export const PUT = conAdmin(async (pedido, { gimnasio, admin }, { params }: { params: Promise<{ id: string }> }) => {
  const datos = limpiarSocio(await leerTextos(pedido, ...CAMPOS_DEL_SOCIO));
  if (Object.keys(revisarSocio(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await editarSocio(gimnasio, admin.id, (await params).id, datos);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
