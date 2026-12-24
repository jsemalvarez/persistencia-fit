import { limpiarCorreo } from '@/comun/correo';
import { conGimnasio, leerTextos, responder } from '@/servidor/api';
import { entrar } from '@/servidor/ingreso';

/** { correo, codigo } → abre la sesión. */
export const POST = conGimnasio(async (pedido, gimnasio) => {
  const { correo, codigo } = await leerTextos(pedido, 'correo', 'codigo');
  if (!/^\d{6}$/.test(codigo)) return responder({ error: 'mal' }, 400);
  const resultado = await entrar(gimnasio, limpiarCorreo(correo), codigo, pedido.headers);
  return 'error' in resultado ? responder(resultado, 400) : responder({ ok: true }, 200, resultado.cookies);
});
