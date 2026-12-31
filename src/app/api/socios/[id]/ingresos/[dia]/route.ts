import { conEquipo, responder } from '@/servidor/api';
import { cargarIngreso, quitarIngreso } from '@/servidor/ingresos';

const ESTADOS = { fecha: 400, no_existe: 404 };

/** El día es '2026-12-29', o "hoy". */
type Contexto = { params: Promise<{ id: string; dia: string }> };

const cambiar = (como: typeof cargarIngreso) =>
  conEquipo(async (_, { gimnasio, persona }, { params }: Contexto) => {
    const { id, dia } = await params;
    const resultado = await como(gimnasio, persona.id, id, dia);
    return 'error' in resultado ? responder(resultado, ESTADOS[resultado.error]) : responder(resultado);
  });

/** Anota que ese socio vino ese día, si se olvidó de mostrar su pase. Se puede hasta seis días para atrás. */
export const PUT = cambiar(cargarIngreso);

/** Saca la que se cargó a mano por error. */
export const DELETE = cambiar(quitarIngreso);
