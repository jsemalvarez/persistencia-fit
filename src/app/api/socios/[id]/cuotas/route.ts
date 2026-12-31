import { CAMPOS_DE_LA_CUOTA, limpiarCuota } from '@/comun/cuota';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { cargarCuota } from '@/servidor/cargar-cuota';

const ESTADOS = { datos: 400, no_existe: 404, plan: 409, encimada: 409 };

/** { plan, precio, medio, desde } → le carga una cuota y su pago. Responde { hasta }: el último día que cubre. */
export const POST = conAdmin(async (pedido, { gimnasio, admin }, { params }: { params: Promise<{ id: string }> }) => {
  const datos = limpiarCuota(await leerTextos(pedido, ...CAMPOS_DE_LA_CUOTA));
  const resultado = await cargarCuota(gimnasio, admin.id, (await params).id, datos);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado, 201);
});
