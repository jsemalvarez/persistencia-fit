import { CAMPOS_DEL_EQUIPO, limpiarEquipo, revisarEquipo } from '@/comun/equipo';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { editarDelEquipo } from '@/servidor/equipo';

const ESTADOS = { repetido: 409, a_si_mismo: 403, no_existe: 404 };

/** { nombre, apellido, correo, rol } → reemplaza los datos de alguien del equipo. */
export const PUT = conAdmin(async (pedido, { gimnasio, admin }, { params }: { params: Promise<{ id: string }> }) => {
  const datos = limpiarEquipo(await leerTextos(pedido, ...CAMPOS_DEL_EQUIPO));
  if (Object.keys(revisarEquipo(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await editarDelEquipo(gimnasio, admin.id, (await params).id, datos);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
