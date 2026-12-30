import { conSocio, responder } from '@/servidor/api';
import { ejercicioEnCurso } from '@/servidor/entrenamiento';

/** Si cambió algo de un ejercicio que está haciendo: su versión, o null si ya no lo tiene. */
export const GET = conSocio(async (_, { gimnasio, socio }, { params }: { params: Promise<{ ejercicio: string }> }) => {
  const ejercicio = await ejercicioEnCurso(gimnasio, socio.id, (await params).ejercicio);
  return responder({ version: ejercicio?.version ?? null });
});
