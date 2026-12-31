import { conAdmin, responder } from '@/servidor/api';
import { autorizarEntrada } from '@/servidor/entrada';
import { cerrarSesion } from '@/servidor/ingreso';

/** Deja este equipo como la entrada del gimnasio. Cierra la sesión del admin: si no, cualquiera que pase por ahí podría abrir el panel. */
export const POST = conAdmin(async (pedido, { gimnasio, admin }) => {
  const cookie = await autorizarEntrada(gimnasio, admin.id);
  return responder({ ok: true }, 201, [cookie, ...(await cerrarSesion(pedido.headers))]);
});
