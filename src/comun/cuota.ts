import { soloErrores } from '@/comun/campos';
import { esFecha, fechaCorta, sumarDias } from '@/comun/fecha';
import { errorDePrecio, limpiarPrecio, type Vencimiento } from '@/comun/plan';

/** Cómo está la cuota de un socio. */
export type Cuota = {
  estado: keyof typeof ESTADOS_DE_LA_CUOTA;
  // Según el estado: cuándo vence o venció, desde cuándo está pausada o cancelada, o cuándo empieza. '2027-01-10'
  fecha: string;
  faltan: number; // días desde hoy hasta esa fecha; negativo si ya pasó
};

export const ESTADOS_DE_LA_CUOTA = {
  activa: 'Al día',
  por_vencer: 'Por vencer',
  vencida: 'Vencida',
  pausada: 'Pausada',
  pendiente: 'Por empezar', // "Pendiente" se podría leer como que la debe
  cancelada: 'Cancelada',
} as const;

/** "Vence el 10/1", "Vence mañana", "Venció el 5/12" */
export function describirFecha({ estado, fecha, faltan }: Cuota): string {
  // El año va solo si es de hace mucho, para que no parezca una fecha reciente.
  const dia = fechaCorta(fecha, { conAnio: faltan < -300 });
  switch (estado) {
    case 'activa':
    case 'por_vencer':
      if (faltan === 0) return 'Vence hoy';
      return faltan === 1 ? 'Vence mañana' : `Vence el ${dia}`;
    case 'vencida':
      return `Venció el ${dia}`;
    case 'pendiente':
      return `Empieza el ${dia}`;
    case 'pausada':
    case 'cancelada':
      return `Desde el ${dia}`;
  }
}

/** Con qué se puede pagar. La app solo lo anota. */
export const MEDIOS = {
  efectivo: { nombre: 'Efectivo' },
  transferencia: { nombre: 'Transferencia' },
  tarjeta: { nombre: 'Tarjeta' },
} as const;

/** Una cuota con lo que se pagó por ella. */
export type Pago = {
  id: string;
  plan: string;
  desde: string;
  vence: string; // con los días de pausa ya sumados
  cancelada: boolean;
  monto: number;
  medio: keyof typeof MEDIOS | null; // sin pago anotado, no se sabe
  cargo: Anotado | null;
  quito: Anotado | null; // si estaba mal cargada
};
/** Quién lo hizo, y qué día por el reloj del gimnasio. */
type Anotado = { quien: string; dia: string };

/** Lo que se carga de cada una. Hasta cuándo cubre no se elige: sale del plan. */
export const CAMPOS_DE_LA_CUOTA = ['plan', 'precio', 'medio', 'desde'] as const;
export type DatosDeLaCuota = Record<(typeof CAMPOS_DE_LA_CUOTA)[number], string>;

/** Lo que hay que saber de un socio para cargarle una: qué día es en su gimnasio, y cuándo vence y de qué plan es la última. */
export type AntesDeCargar = { hoy: string; vence: string | null; plan: string | null };

/** El último día que cubre una cuota que empieza ese día. */
export function venceEl(vencimiento: Vencimiento, desde: string): string {
  const [anio, mes, dia] = desde.split('-').map(Number);
  const finDeMes = (cual: number) => new Date(Date.UTC(anio, cual, 0));
  if (vencimiento === 'fin_de_mes') return finDeMes(mes).toISOString().slice(0, 10);
  const fecha = finDeMes(mes + 1); // si ese mes no llega al día, vence el último
  fecha.setUTCDate(Math.min(dia, fecha.getUTCDate()));
  return fecha.toISOString().slice(0, 10);
}

/** Desde cuándo corre la que sigue a una que vence ese día. Las que van al mes empiezan ese mismo día, y así conservan el de siempre. */
export const sigueEl = (vencimiento: Vencimiento, vence: string) => (vencimiento === 'fin_de_mes' ? sumarDias(vence, 1) : vence);

/** Entre qué días puede empezar: hasta un año para atrás, o un mes después de hoy o de que venza la que tiene. */
export const limitesDeLaCuota = ({ hoy, vence }: AntesDeCargar) => ({
  min: sumarDias(hoy, -365),
  max: sumarDias(vence && vence > hoy ? vence : hoy, 31),
});

/** Si ya tiene pagos esos días. Puede empezar el día en que vence la anterior, pero tiene que llegar más lejos. */
export const seEncima = ({ vence }: AntesDeCargar, desde: string, hasta: string) => vence !== null && (vence > desde || vence >= hasta);

export const limpiarCuota = (datos: DatosDeLaCuota): DatosDeLaCuota => ({ ...datos, precio: limpiarPrecio(datos.precio) });

/** Qué hay que corregir en cada campo, con los datos ya limpios. Si está todo bien, no devuelve nada. */
export const revisarCuota = ({ plan, precio, medio, desde }: DatosDeLaCuota, antes: AntesDeCargar) =>
  soloErrores({
    plan: plan ? undefined : 'Elegí uno.',
    precio: errorDePrecio(precio),
    medio: Object.hasOwn(MEDIOS, medio) ? undefined : 'Elegí uno.',
    desde: errorDeDesde(desde, antes),
  });

function errorDeDesde(desde: string, antes: AntesDeCargar) {
  if (!esFecha(desde)) return 'Elegí el día.';
  const { min, max } = limitesDeLaCuota(antes);
  if (desde < min) return 'Se puede hasta un año para atrás.';
  if (desde > max) return 'Se puede hasta un mes para adelante.';
}
