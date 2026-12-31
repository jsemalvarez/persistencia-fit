import { errorDeNombre, sinEspaciosDeMas, soloErrores } from '@/comun/campos';

/** Cuándo vence una cuota, según su plan. */
export const VENCIMIENTOS = {
  mes_desde_alta: { nombre: 'Al mes', hace: 'Si empieza el 14 de abril, vence el 14 de mayo.' },
  fin_de_mes: { nombre: 'A fin de mes', hace: 'Si empieza el 14 de abril, vence el 30 de abril.' },
} as const;
export type Vencimiento = keyof typeof VENCIMIENTOS;

/** Si el plan se puede elegir al cargar una cuota. */
export const ESTADOS_DEL_PLAN = {
  activo: { nombre: 'En venta', hace: 'Aparece al cargar una cuota.' },
  retirado: { nombre: 'Retirado', hace: 'No se puede elegir más. Las cuotas ya cargadas no cambian.' },
} as const;

/** Lo que el admin carga de cada uno. */
export const CAMPOS_DEL_PLAN = ['nombre', 'precio', 'vencimiento', 'estado'] as const;
export type DatosDelPlan = Record<(typeof CAMPOS_DEL_PLAN)[number], string>;

const TOPE = 99_999_999;

const CON_CENTAVOS = { minimumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger' } as const;
const numeros = new Intl.NumberFormat('es-AR', CON_CENTAVOS);
const pesos = new Intl.NumberFormat('es-AR', { ...CON_CENTAVOS, style: 'currency', currency: 'ARS' });

/** "$ 40.000", y con centavos solo si tiene: "$ 40.000,50" */
export const enPesos = (precio: number) => pesos.format(precio);

/** Lo mismo sin el signo, como va en el campo. */
export const escribirPrecio = (precio: number) => numeros.format(precio);

/**
 * Un precio, de como se escribe acá: "40000", "40.000", "$ 40.000,50". El punto separa los miles.
 * Es null si no se entiende: "40.5" podría ser cuarenta pesos o cuarenta mil, y no se adivina.
 */
export function leerPrecio(escrito: string): number | null {
  const sinSigno = escrito.replace(/^\s*\$|\s/g, '');
  if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(sinSigno)) return null;
  return Number(sinSigno.replaceAll('.', '').replace(',', '.'));
}

/** El precio con sus puntos. Si no se entiende queda como está, para corregirlo. */
export function limpiarPrecio(precio: string): string {
  const leido = leerPrecio(precio);
  return leido === null ? precio.trim() : escribirPrecio(leido);
}

/** Los datos como se guardan: sin espacios de más, y el precio con sus puntos. */
export function limpiarPlan({ nombre, precio, vencimiento, estado }: DatosDelPlan): DatosDelPlan {
  return { nombre: sinEspaciosDeMas(nombre), precio: limpiarPrecio(precio), vencimiento, estado };
}

/** Qué hay que corregir en cada campo, con los datos ya limpios. Si está todo bien, no devuelve nada. */
export const revisarPlan = ({ nombre, precio, vencimiento, estado }: DatosDelPlan) =>
  soloErrores({
    nombre: errorDeNombre(nombre, 'Falta el nombre.'),
    precio: errorDePrecio(precio),
    vencimiento: Object.hasOwn(VENCIMIENTOS, vencimiento) ? undefined : 'Elegí uno.',
    estado: Object.hasOwn(ESTADOS_DEL_PLAN, estado) ? undefined : 'Elegí uno.',
  });

export function errorDePrecio(precio: string) {
  if (!precio) return 'Falta el precio.';
  const leido = leerPrecio(precio);
  if (leido === null) return 'Escribilo como 40.000 o 40.000,50.';
  if (leido > TOPE) return `Es muy alto. Hasta ${escribirPrecio(TOPE)}.`;
}
