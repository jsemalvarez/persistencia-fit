import { conMayuscula } from '@/comun/texto';

export const DIAS_DE_LA_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** "Viernes 18 de diciembre", según el reloj del gimnasio. */
export function fechaLarga(fecha: Date, zonaHoraria: string): string {
  const formato = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: zonaHoraria });
  return conMayuscula(formato.format(fecha).replace(',', ''));
}

/** "18:05", según el reloj del gimnasio. */
export const horaCorta = (hora: Date, zonaHoraria: string) =>
  new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zonaHoraria }).format(hora);

/** De '2026-12-29' a "martes 29". */
export function diaConNumero(fecha: string): string {
  const dia = new Date(fecha);
  return `${DIAS_DE_LA_SEMANA[(dia.getUTCDay() + 6) % 7]} ${dia.getUTCDate()}`;
}

/** De '2027-01-10' a "10/1", o "10/1/27" con el año. */
export function fechaCorta(fecha: string, { conAnio = false } = {}): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return conAnio ? `${dia}/${mes}/${anio % 100}` : `${dia}/${mes}`;
}
