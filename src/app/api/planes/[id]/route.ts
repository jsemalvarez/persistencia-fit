import { CAMPOS_DEL_PLAN, limpiarPlan, revisarPlan } from '@/comun/plan';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { editarPlan } from '@/servidor/planes';

const ESTADOS = { repetido: 409, no_existe: 404 };

/** { nombre, precio, vencimiento, estado } → reemplaza los datos de un plan. */
export const PUT = conAdmin(async (pedido, { gimnasio, admin }, { params }: { params: Promise<{ id: string }> }) => {
  const datos = limpiarPlan(await leerTextos(pedido, ...CAMPOS_DEL_PLAN));
  if (Object.keys(revisarPlan(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await editarPlan(gimnasio, admin.id, (await params).id, datos);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
