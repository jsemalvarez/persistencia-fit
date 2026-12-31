import { CAMPOS_DEL_PLAN, limpiarPlan, revisarPlan } from '@/comun/plan';
import { conAdmin, leerTextos, responder } from '@/servidor/api';
import { crearPlan } from '@/servidor/planes';

/** { nombre, precio, vencimiento, estado } → crea un plan del gimnasio. El precio va como se escribe: "40.000". */
export const POST = conAdmin(async (pedido, { gimnasio, admin }) => {
  const datos = limpiarPlan(await leerTextos(pedido, ...CAMPOS_DEL_PLAN));
  if (Object.keys(revisarPlan(datos)).length > 0) return responder({ error: 'datos' }, 400);
  const resultado = await crearPlan(gimnasio, admin.id, datos);
  return 'error' in resultado ? responder(resultado, 409) : responder(resultado, 201);
});
