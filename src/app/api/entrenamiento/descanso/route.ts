import { leerCual } from '@/comun/entrenamiento';
import { conSocio, leerDatos, responder } from '@/servidor/api';
import { terminarDescanso } from '@/servidor/entrenamiento';

/** { ejercicio, numero } → ya descansó de esa serie. Si ese descanso ya había terminado, no pasa nada. */
export const POST = conSocio(async (pedido, { gimnasio, socio }) => {
  const { ejercicio, numero } = leerCual(await leerDatos(pedido));
  await terminarDescanso(gimnasio, socio.id, ejercicio, numero);
  return responder({ ok: true });
});
