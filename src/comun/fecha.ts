import { conMayuscula } from '@/comun/texto';

// Los días van como texto, '2026-12-29', porque no tienen hora ni zona. Así también se comparan: el menor es el de antes.

export const DIAS_DE_LA_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** "Viernes 18 de diciembre", según el reloj del gimnasio. */
export function fechaLarga(fecha: Date, zonaHoraria: string): string {
  const formato = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: zonaHoraria });
  return conMayuscula(formato.format(fecha).replace(',', ''));
}

/** "18:05", según el reloj del gimnasio. */
export const horaCorta = (hora: Date, zonaHoraria: string) =>
  new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zonaHoraria }).format(hora);

const UN_DIA = 86_400_000;

/** Si el texto es un día que existe, escrito como '2026-12-29'. */
export function esFecha(texto: string): boolean {
  const fecha = /^\d{4}-\d\d-\d\d$/.test(texto) ? new Date(texto) : null;
  return fecha !== null && !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
}

/** Cuántos días van de uno a otro; negativo si el segundo es anterior. */
export const diasEntre = (uno: string, otro: string) => (Date.parse(otro) - Date.parse(uno)) / UN_DIA;

export const sumarDias = (fecha: string, dias: number) => new Date(Date.parse(fecha) + dias * UN_DIA).toISOString().slice(0, 10);

/** De '2027-01-30' a "30 de enero". Si de hoy a ese día hay casi un año o más, lleva el año. */
export function fechaConMes(fecha: string, hoy: string): string {
  const lejos = Math.abs(diasEntre(hoy, fecha)) > 300;
  const formato = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: lejos ? 'numeric' : undefined, timeZone: 'UTC' });
  return formato.format(new Date(fecha));
}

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
