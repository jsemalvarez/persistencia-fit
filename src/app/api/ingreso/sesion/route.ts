import { conGimnasio, responder } from '@/servidor/api';
import { renovarSesion } from '@/servidor/ingreso';

/** Quién entró. Además corre el vencimiento de la sesión. */
export const GET = conGimnasio(async (pedido, gimnasio) => {
  const { socio, cookies } = await renovarSesion(gimnasio, pedido.headers);
  return socio
    ? responder({ socio: { nombre: socio.nombre, color: socio.color } }, 200, cookies)
    : responder({ error: 'sesion' }, 401, cookies);
});
