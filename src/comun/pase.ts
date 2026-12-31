/** Lo que se dibuja en el QR, y en cuántos milisegundos cambia y deja de servir. */
export type Pase = { codigo: string; cambia: number; vence: number };

/** El pase, y cuál fue su último ingreso: si cambia con el pase a la vista, es que se lo leyeron. */
export type PaseALaVista = Pase & { ingreso: string | null };

// Hablan de venir, nunca de cargas ni del cuerpo. Que no sean un múltiplo de siete: si no, cada lunes toca siempre la misma.
export const FRASES = [
  'Venir ya es la parte difícil.',
  'Hoy también cuenta.',
  'De a poco, pero seguido.',
  'Este rato es tuyo.',
  'Volver siempre es buena idea.',
  'Un día más y ya es costumbre.',
  'Cada uno a su ritmo.',
  'Empezar es casi todo.',
  'Despacio también se avanza.',
  'Con ganas o sin ganas, viniste.',
  'Lo de hoy queda hecho.',
  'Un rato para vos, sin apuro.',
  'Lo que se repite se hace fuerte.',
  'Llegaste, y eso ya suma.',
  'La constancia no hace ruido.',
  'Hoy hiciste lugar para vos.',
  'Nadie te corre.',
  'Siempre se puede volver a empezar.',
  'Ya estás acá. Lo demás sale.',
  'Acá se viene a estar bien.',
];

/** La misma para todos en el día, por el reloj del gimnasio. */
export function fraseDelDia(fecha: Date, zonaHoraria: string): string {
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria }).format(fecha); // '2026-12-30'
  return FRASES[(Date.parse(hoy) / 86_400_000) % FRASES.length];
}
