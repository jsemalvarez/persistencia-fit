import { errorDeNombre, sinEspaciosDeMas, soloErrores } from '@/comun/campos';
import { MUSCULOS, type Musculo } from '@/comun/musculos';

/** Lo que se carga de un ejercicio propio del gimnasio. */
export type DatosDelEjercicio = { nombre: string; principal: Musculo; secundarios: Musculo[] };

export type ErroresDelEjercicio = Partial<Record<keyof DatosDelEjercicio, string>>;

const esMusculo = (dato: unknown): dato is Musculo => typeof dato === 'string' && Object.hasOwn(MUSCULOS, dato);

/**
 * Un ejercicio listo para guardar, o lo que hay que corregir.
 * Lee lo que se escribió en el formulario y también lo que llega a la API, que puede ser cualquier cosa.
 */
export function leerEjercicio(datos: unknown): { ejercicio: DatosDelEjercicio } | { errores: ErroresDelEjercicio } {
  const { nombre: escrito, principal, secundarios } = Object(datos) as Record<string, unknown>;
  const nombre = sinEspaciosDeMas(typeof escrito === 'string' ? escrito : '');
  const apoyo = Array.isArray(secundarios) ? secundarios : [];
  const errores = soloErrores({
    nombre: errorDeNombre(nombre, 'Falta el nombre.'),
    principal: esMusculo(principal) ? undefined : 'Elegí el músculo que más trabaja.',
    secundarios: apoyo.every(esMusculo) ? undefined : 'Hay un músculo que no existe.',
  });
  if (!esMusculo(principal) || Object.keys(errores).length > 0) return { errores };
  // El principal ya cuenta: no va también como apoyo.
  return { ejercicio: { nombre, principal, secundarios: [...new Set(apoyo)].filter((musculo) => musculo !== principal) } };
}
