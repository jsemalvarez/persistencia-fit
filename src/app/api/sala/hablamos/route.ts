import { conEquipo, leerTextos, responder } from '@/servidor/api';
import { yaHablaron } from '@/servidor/sala';

/** { socio } → quien lo pide ya habló con esa persona. Si mientras tanto terminó de entrenar, no pasa nada. */
export const POST = conEquipo(async (pedido, { gimnasio, persona }) => {
  const { socio } = await leerTextos(pedido, 'socio');
  await yaHablaron(gimnasio, persona.id, socio);
  return responder({ ok: true });
});
