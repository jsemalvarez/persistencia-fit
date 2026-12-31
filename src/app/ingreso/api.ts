import type { DatosAviso } from '@/ui/Aviso';
import { AVISOS_DE_SIEMPRE, mandar } from '../mandar';

const AVISOS = {
  vacio: { titulo: 'Falta el correo', texto: 'Escribilo para que te mandemos el código.' },
  incompleto: { titulo: 'Ese correo está incompleto', texto: 'Tiene que ser como nombre@correo.com.' },
  desconocido: {
    titulo: 'No encontramos ese correo',
    texto: 'Fijate si está bien escrito. Si está bien, pedile a recepción que lo cargue.',
  },
  baja: { titulo: 'Tu acceso está dado de baja', texto: 'Hablá con el gimnasio para volver a entrar.' },
  sinPermiso: { titulo: 'Ese correo no puede entrar acá', texto: 'Fijate si está bien escrito.' },
  muchos: { titulo: 'Se pidieron muchos códigos', texto: 'Esperá un rato y probá de nuevo.' },
  envio: { titulo: 'No pudimos mandarte el correo', texto: 'Probá de nuevo en un momento.' },
  mal: { titulo: 'Ese código no es', texto: 'Usá el del último correo que te mandamos.' },
  vencido: { titulo: 'Ese código ya no sirve', texto: 'Pedí otro y te lo mandamos.' },
  ...AVISOS_DE_SIEMPRE,
} satisfies Record<string, DatosAviso>;

export type Motivo = keyof typeof AVISOS;

export const avisoDe = (motivo: Motivo): DatosAviso => AVISOS[motivo];

type Respuesta<T> = { datos: T } | { motivo: Motivo };

async function alIngreso<T>(ruta: string, cuerpo: object): Promise<Respuesta<T>> {
  const respuesta = await mandar<T>(`ingreso/${ruta}`, cuerpo);
  if ('datos' in respuesta) return respuesta;
  return { motivo: respuesta.motivo in AVISOS ? (respuesta.motivo as Motivo) : 'falla' };
}

/** Pide un código. Devuelve cuántos segundos faltan para poder pedir otro. */
export const pedirCodigo = (correo: string) => alIngreso<{ espera: number }>('codigo', { correo });

export const entrar = (correo: string, codigo: string) => alIngreso<{ ok: true }>('entrar', { correo, codigo });
