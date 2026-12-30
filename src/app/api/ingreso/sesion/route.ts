import { conPuerta, responder } from '@/servidor/api';
import { cerrarSesion, renovarSesion } from '@/servidor/ingreso';

/** Quién entró. Además corre el vencimiento de la sesión. */
export const GET = conPuerta(async (pedido, puerta) => {
  const { persona, cookies } = await renovarSesion(puerta, pedido.headers);
  return persona
    ? responder({ rol: persona.rol, nombre: persona.nombre, color: persona.color }, 200, cookies)
    : responder({ error: 'sesion' }, 401, cookies);
});

/** Cierra la sesión en este navegador. */
export const DELETE = conPuerta(async (pedido) => responder({ ok: true }, 200, await cerrarSesion(pedido.headers)));
