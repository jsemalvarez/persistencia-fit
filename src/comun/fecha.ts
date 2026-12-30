import { conMayuscula } from '@/comun/texto';

export const DIAS_DE_LA_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** "Viernes 18 de diciembre", según el reloj del gimnasio. */
export function fechaLarga(fecha: Date, zonaHoraria: string): string {
  const formato = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: zonaHoraria });
  return conMayuscula(formato.format(fecha).replace(',', ''));
}

/** De '2027-01-10' a "10/1", o "10/1/27" con el año. */
export function fechaCorta(fecha: string, { conAnio = false } = {}): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return conAnio ? `${dia}/${mes}/${anio % 100}` : `${dia}/${mes}`;
}
