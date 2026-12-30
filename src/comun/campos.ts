import { esCorreo } from '@/comun/correo';

// Lo que comparten los formularios. Cada uno se revisa igual en la pantalla y en el servidor.

export const LARGO = 80;

export const sinEspaciosDeMas = (texto: string) => texto.trim().replace(/\s+/g, ' ');

/** Lo que llega a la API puede ser cualquier cosa: si no es texto, queda vacío. */
export const texto = (dato: unknown) => (typeof dato === 'string' ? dato : '');

/** Un número, o cómo se escribe: con coma o con punto. Vacío es null, y lo que no es un número, NaN. */
export function numero(dato: unknown): number | null {
  if (typeof dato === 'number') return dato;
  const escrito = texto(dato).trim().replace(',', '.');
  if (!escrito) return null;
  return /^\d+(\.\d+)?$/.test(escrito) ? Number(escrito) : NaN;
}

export const enteroHasta = (cuanto: number, tope: number) => Number.isInteger(cuanto) && cuanto >= 1 && cuanto <= tope;

/** Qué hay que corregir en un nombre, o undefined si está bien. */
export function errorDeNombre(nombre: string, siFalta: string) {
  if (!nombre) return siFalta;
  if (nombre.length > LARGO) return `Es muy largo. Hasta ${LARGO} letras.`;
}

/** Lo mismo para un correo. Vacío es que falta, y eso lo decide cada formulario. */
export function errorDeCorreo(correo: string) {
  if (!esCorreo(correo)) return 'Tiene que ser como nombre@correo.com.';
}

/** Deja solo los campos que tienen algo para corregir. Si está todo bien, queda vacío. */
export const soloErrores = <C extends string>(errores: Record<C, string | undefined>) =>
  Object.fromEntries(Object.entries(errores).filter(([, error]) => error)) as Partial<Record<C, string>>;
