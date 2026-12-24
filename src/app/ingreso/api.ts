import type { DatosAviso } from '@/ui/Aviso';

const AVISOS = {
  vacio: { titulo: 'Falta el correo', texto: 'Escribilo para que te mandemos el código.' },
  incompleto: { titulo: 'Ese correo está incompleto', texto: 'Tiene que ser como nombre@correo.com.' },
  desconocido: {
    titulo: 'No encontramos ese correo',
    texto: 'Fijate si está bien escrito. Si está bien, pedile a recepción que lo cargue.',
  },
  muchos: { titulo: 'Se pidieron muchos códigos', texto: 'Esperá un rato y probá de nuevo.' },
  envio: { titulo: 'No pudimos mandarte el correo', texto: 'Probá de nuevo en un momento.' },
  mal: { titulo: 'Ese código no es', texto: 'Usá el del último correo que te mandamos.' },
  vencido: { titulo: 'Ese código ya no sirve', texto: 'Pedí otro y te lo mandamos.' },
  conexion: { titulo: 'No hay conexión', texto: 'Fijate si tenés internet y probá de nuevo.' },
  falla: { titulo: 'Algo falló de nuestro lado', texto: 'Probá de nuevo en un momento.' },
} satisfies Record<string, DatosAviso>;

export type Motivo = keyof typeof AVISOS;

export const avisoDe = (motivo: Motivo): DatosAviso => AVISOS[motivo];

type Respuesta<T> = { datos: T } | { motivo: Motivo };

async function mandar<T>(ruta: string, cuerpo: object): Promise<Respuesta<T>> {
  let respuesta;
  try {
    respuesta = await fetch(`/api/ingreso/${ruta}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    return { motivo: 'conexion' };
  }
  const datos = await respuesta.json().catch(() => null);
  if (respuesta.ok && datos) return { datos };
  return { motivo: datos?.error in AVISOS ? datos.error : 'falla' };
}

/** Pide un código. Devuelve cuántos segundos faltan para poder pedir otro. */
export const pedirCodigo = (correo: string) => mandar<{ espera: number }>('codigo', { correo });

export const entrar = (correo: string, codigo: string) => mandar<{ ok: true }>('entrar', { correo, codigo });
