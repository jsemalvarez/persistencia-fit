import { conAdmin, responder } from '@/servidor/api';
import { quitarEntrada } from '@/servidor/entrada';

/** Ese equipo deja de ser una entrada. Si otro admin ya lo había quitado, da lo mismo. */
export const DELETE = conAdmin(async (_, { gimnasio, admin }, { params }: { params: Promise<{ id: string }> }) => {
  await quitarEntrada(gimnasio, admin.id, (await params).id);
  return responder({ ok: true });
});
