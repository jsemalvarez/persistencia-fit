import { conAdmin, responder } from '@/servidor/api';
import { quitarCuota } from '@/servidor/pagos';

const ESTADOS = { no_existe: 404, no_es_la_ultima: 409 };

/** Quita una cuota mal cargada. Solo la última: de ahí para atrás, de a una. */
export const DELETE = conAdmin(async (_, { gimnasio, admin }, { params }: { params: Promise<{ id: string; cuota: string }> }) => {
  const { id, cuota } = await params;
  const resultado = await quitarCuota(gimnasio, admin.id, id, cuota);
  return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
});
